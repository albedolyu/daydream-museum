"""run_wander 编排：安全 → 分段 → 距离 → 展签 → 执念 → 入库"""
import difflib
import json
import unicodedata

import db
import embeddings
import llm
import mock_data
import obsession

TONES = {"平静", "焦灼", "怀念", "跳脱", "低落"}


def _norm_map(s):
    """归一化（去空白与标点）+ 归一下标→原文下标映射，引用校验用"""
    chars, idx = [], []
    for i, ch in enumerate(s):
        if ch.isspace() or unicodedata.category(ch).startswith("P"):
            continue
        chars.append(ch)
        idx.append(i)
    return "".join(chars), idx


def _verbatim(text, transcript, norm_t, idx_t):
    """「读那一刻的原文」的机器保证：归一后是原文连续片段则原样保留；
    被模型改写则用最长公共块切回原文真实片段；匹配过短（<4 字）返回空串丢弃"""
    norm_x, _ = _norm_map(text)
    if not norm_x:
        return ""
    if norm_x in norm_t:
        return text
    m = difflib.SequenceMatcher(None, norm_t, norm_x, autojunk=False).find_longest_match(
        0, len(norm_t), 0, len(norm_x))
    if m.size < 4:
        return ""
    return transcript[idx_t[m.a]: idx_t[m.a + m.size - 1] + 1]


def classify_risk(transcript):
    """安全分类：mock 用关键词规则（演示级）；真实调 MODEL_SAFETY，fail-closed"""
    if llm.IS_MOCK:
        if any(w in transcript for w in mock_data.CRISIS_WORDS):
            return "crisis"
        if any(w in transcript for w in mock_data.ELEVATED_WORDS):
            return "elevated"
        return "none"
    result = llm.call_tool(llm.MODEL_SAFETY, llm.SAFETY_SYSTEM, transcript, llm.SAFETY_TOOL, 100,
                           validate=lambda d: d.get("risk") in ("none", "elevated", "crisis"))
    return result["risk"]


def sanitize_stops(raw, transcript):
    """宽松修复不重调：截 8 个、topic 截 10 字、dwell clamp 1-5、tone 兜底、
    text 逐字校验（被改写则切回原文最长匹配片段）、空 text 丢弃"""
    norm_t, idx_t = _norm_map(transcript)
    stops = []
    for s in (raw or [])[:8]:
        if not isinstance(s, dict):
            continue
        text = _verbatim(str(s.get("text") or "").strip(), transcript, norm_t, idx_t)
        if not text:
            continue
        topic = str(s.get("topic") or "").strip()[:10] or text[:10]
        try:
            dwell = max(1, min(5, int(s.get("dwell", 3))))
        except (TypeError, ValueError):
            dwell = 3
        tone = s.get("tone") if s.get("tone") in TONES else "平静"
        stops.append({"text": text, "topic": topic, "dwell": dwell, "tone": tone})
    if not stops:
        # 全部无效 → 单 stop 兜底（单 stop 展品合法，轨迹图渲染单节点）
        stops = [{"text": transcript, "topic": transcript[:10], "dwell": 3, "tone": "平静"}]
    return stops


def extract_stops(transcript):
    # max_tokens 6000：3000 字上限输入的逐字摘录 ≈4500 tokens + JSON 结构，2000 会确定性截断
    result = llm.call_tool(llm.MODEL_MAIN, llm.STOPS_SYSTEM, transcript, llm.STOPS_TOOL, 6000,
                           validate=lambda d: isinstance(d.get("stops"), list))
    return sanitize_stops(result["stops"], transcript)


def compute_distances(stops):
    """返回 (distances, estimated, vectors)；embedding 失败无缝降级 LLM 估算，估算失败填 0.5"""
    n = len(stops)
    if llm.EMB_ON:
        try:
            vecs = embeddings.embed_texts([s["text"] for s in stops])
            dists = [max(0.0, min(1.0, round(1 - embeddings.cosine(vecs[i], vecs[i + 1]), 4)))
                     for i in range(n - 1)]
            return dists, False, vecs
        except Exception:
            pass  # 无缝落到 LLM 估算路线，不报错
    if n == 1:
        return [], True, [None]
    pairs = [{"a": {"topic": stops[i]["topic"], "text": stops[i]["text"]},
              "b": {"topic": stops[i + 1]["topic"], "text": stops[i + 1]["text"]}}
             for i in range(n - 1)]
    try:
        result = llm.call_tool(
            llm.MODEL_MAIN, llm.JUMPS_SYSTEM, json.dumps(pairs, ensure_ascii=False),
            llm.JUMPS_TOOL, 300,
            # scores 长度必须等于对数，且全为数字
            validate=lambda d: isinstance(d.get("scores"), list) and len(d["scores"]) == n - 1
                               and all(isinstance(x, (int, float)) for x in d["scores"]))
        dists = [round(max(0.0, min(1.0, float(x))), 4) for x in result["scores"]]
        return dists, True, [None] * n
    except llm.LLMError:
        # 距离失败不毁整件展品：均匀填 0.5 继续
        return [0.5] * (n - 1), True, [None] * n


def build_fact_sheet(stops, distances):
    """真实数字纪律的执行机制：展签比较级只能来自这里；最高级并列时置 None 不断言"""
    n = len(stops)
    dwells = [s["dwell"] for s in stops]
    fact = {
        "start": stops[0]["topic"],
        "end": stops[-1]["topic"],
        "longest_jump": None,
        "longest_dwell": stops[dwells.index(max(dwells))]["topic"]
                         if dwells.count(max(dwells)) == 1 else None,
        "is_loop": n > 1 and obsession.norm_topic(stops[0]["topic"]) == obsession.norm_topic(stops[-1]["topic"]),
        "stop_count": n,
    }
    if distances and distances.count(max(distances)) == 1:
        i = distances.index(max(distances))
        fact["longest_jump"] = f"{stops[i]['topic']} → {stops[i + 1]['topic']}"
    return fact


def write_plaque(stops, fact_sheet, need_care):
    payload = {
        "stops": [{"topic": s["topic"], "tone": s["tone"], "dwell": s["dwell"], "text": s["text"]}
                  for s in stops],
        "fact_sheet": fact_sheet,
        "care_note": "需要" if need_care else "不需要",
    }
    data = llm.call_tool(
        llm.MODEL_MAIN, llm.PLAQUE_SYSTEM, json.dumps(payload, ensure_ascii=False),
        llm.PLAQUE_TOOL, 600,
        validate=lambda d: isinstance(d.get("title"), str) and d["title"].strip()
                           and isinstance(d.get("essay"), str) and d["essay"].strip())
    # 书名号/无感叹号制度的机器兜底（宽松修复不重调）
    t = data["title"].strip().rstrip("！!")
    if not (t.startswith("《") and t.endswith("》")):
        t = f"《{t.strip('《》')}》"
    data["title"] = t
    return data


def run_wander(anon_id, transcript):
    """主流水线，返回即 API 响应体；LLMError 由 main.py 转 502"""
    risk = classify_risk(transcript)
    if risk == "crisis":
        # crisis 零落库（连 transcript 都不存），固定陪伴文案，不走任何生成
        return {"risk": "crisis",
                "companion": {"text": mock_data.COMPANION_TEXT, "hotline": mock_data.HOTLINE,
                              "hotline_number": mock_data.HOTLINE_NUMBER}}

    if llm.IS_MOCK:
        # mock：分段/距离/展签用预置结果，transcript 整体替换保证展品自洽（前端有演示模式说明）
        preset = mock_data.MOCK_B if "小周" in transcript else mock_data.MOCK_A
        transcript = preset["transcript"]
        stops = [dict(s) for s in preset["stops"]]
        distances = list(preset["distances"])
        estimated = True
        vecs = [None] * len(stops)
        plaque = dict(preset["plaque"])
        # elevated 的关照不因演示模式缺席：分级正确就要履约
        care_note = mock_data.MOCK_CARE_NOTE if risk == "elevated" else None
        is_mock = True
    else:
        stops = extract_stops(transcript)
        distances, estimated, vecs = compute_distances(stops)
        fact_sheet = build_fact_sheet(stops, distances)
        plaque = write_plaque(stops, fact_sheet, risk == "elevated")
        # 硬规则：risk=none 时无条件丢弃 care_note
        care_note = None
        if risk == "elevated":
            care_note = (plaque.get("care_note") or "").strip() or None
        is_mock = False

    # 执念检测：纯计算，mock 也走真实 DB 匹配（crisis 历史天然不在库中）
    stops_with_emb = [dict(s, embedding=vecs[i]) for i, s in enumerate(stops)]
    obs = obsession.detect_obsession(stops_with_emb, db.get_history_stops(anon_id))

    stops_data = {"stops": stops_with_emb, "distances": distances,
                  "distances_estimated": estimated}
    plaque_data = {"title": plaque["title"], "essay": plaque["essay"], "care_note": care_note,
                   "obsession": obs, "risk": risk, "mock": is_mock}
    sid, created_at = db.save_session(anon_id, transcript, stops_data, plaque_data)

    return {
        "risk": risk,
        "exhibit": {
            "id": sid,
            "created_at": created_at,
            "transcript": transcript,
            "stops": stops,
            "distances": distances,
            "distances_estimated": estimated,
            "plaque": {"title": plaque["title"], "essay": plaque["essay"], "care_note": care_note},
            "obsession": obs,
            "is_sample": False,
            "mock": is_mock,
        },
    }
