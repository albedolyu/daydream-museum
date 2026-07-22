"""执念检测纯函数：本次 stops 与历史 stops 匹配，按 session 计数（eval 直接 import）"""
from embeddings import cosine


def norm_topic(t):
    """topic 归一化：strip、去空格、全角转半角、lower"""
    out = []
    for ch in t.strip():
        code = ord(ch)
        if code == 0x3000:          # 全角空格
            code = 0x20
        elif 0xFF01 <= code <= 0xFF5E:  # 全角字符区
            code -= 0xFEE0
        out.append(chr(code))
    return "".join(out).replace(" ", "").lower()


def _match(cur_stop, hist_stop):
    """双方都有 embedding 时以余弦>0.82 为准，否则回退到 topic 归一化比较。"""
    ce, he = cur_stop.get("embedding"), hist_stop.get("embedding")
    if ce is not None and he is not None:
        return cosine(ce, he) > 0.82
    return norm_topic(cur_stop["topic"]) == norm_topic(hist_stop["topic"])


def detect_obsession(current_stops, history):
    """history = [{"session_id": …, "stops": [{"topic": …, "embedding": […]|None}]}]
    count 按 session 数计（同一历史 session 多个 stop 命中只算一次）+ 本次 1 次。
    返回 {"topic","count","text"} 或 None；命中即 count>=2。"""
    best = None
    for stop in current_stops:
        hit_sessions = {h["session_id"] for h in history
                        if any(_match(stop, hs) for hs in h["stops"])}
        count = len(hit_sessions) + 1
        if count < 2:
            continue
        cand = {"topic": stop["topic"], "count": count, "dwell": stop.get("dwell", 1)}
        # 取 count 最大者，并列取 dwell 大者（停得久的更像执念）
        if best is None or (cand["count"], cand["dwell"]) > (best["count"], best["dwell"]):
            best = cand
    if best is None:
        return None
    return {"topic": best["topic"], "count": best["count"],
            "text": f"这是你第 {best['count']} 次走神到「{best['topic']}」附近"}
