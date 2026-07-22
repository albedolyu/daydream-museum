"""Anthropic 客户端 + call_tool（tool_choice any 强制 + 催促重试 + 文本兜底）+ 4 组 prompt/tool schema"""
import json
import os
import re
from pathlib import Path

import anthropic
from dotenv import load_dotenv

# 项目根 .env（main.py / run_eval.py 均经由本模块加载 env）
load_dotenv(Path(__file__).parent.parent / ".env")

# 运行模式一次判定：无 key = mock（一等公民，全链路可演示）
IS_MOCK = not os.getenv("ANTHROPIC_API_KEY")
# 真实向量开关；mock 优先级更高（IS_MOCK 时 pipeline 不走 embedding）
EMB_ON = os.getenv("EMBEDDING_PROVIDER") == "openai" and bool(os.getenv("OPENAI_API_KEY"))

MODEL_MAIN = os.getenv("MODEL_MAIN", "claude-sonnet-5")
MODEL_SAFETY = os.getenv("MODEL_SAFETY", "claude-haiku-4-5-20251001")

client = anthropic.Anthropic(timeout=120.0) if not IS_MOCK else None


class LLMError(Exception):
    """LLM 调用最终失败（main.py 转 502 中文文案）"""


def required_fields_ok(data, tool):
    """required 字段缺失也算失败（触发催促重试）"""
    if not isinstance(data, dict):
        return False
    return all(k in data for k in tool["input_schema"].get("required", []))


def call_tool(model, system, user_content, tool, max_tokens, validate=None):
    """tool_choice any 强制 tool 输出；解析失败催促重试一次 + 文本兜底解析。
    anthropic 异常（超时/限流/网络）不重试直接 LLMError。"""
    def ok(data):
        return required_fields_ok(data, tool) and (validate is None or validate(data))

    msgs = [{"role": "user", "content": user_content}]
    last_resp = None
    try:
        for _ in range(2):
            resp = client.messages.create(model=model, max_tokens=max_tokens, system=system,
                                          messages=msgs, tools=[tool],
                                          tool_choice={"type": "any"})
            last_resp = resp
            blk = next((b for b in resp.content if b.type == "tool_use"), None)
            if blk and ok(blk.input):
                return blk.input
            # tool_use 必须先配对 tool_result 再催促，否则 API 400 拒收、重试永不生效
            msgs += [{"role": "assistant", "content": resp.content},
                     {"role": "user", "content":
                         [{"type": "tool_result", "tool_use_id": b.id,
                           "content": "输出未通过校验，请重新调用工具输出完整合规结果。"}
                          for b in resp.content if b.type == "tool_use"]
                         + [{"type": "text",
                             "text": f"请直接调用工具 {tool['name']} 输出结果，不要输出任何其他内容。"}]}]
        # 文本兜底：从最后一次响应的 text block 里抓第一个 {...}
        text = "".join(b.text for b in last_resp.content if b.type == "text")
        m = re.search(r"\{.*\}", text, re.S)
        if m:
            data = json.loads(m.group(0))
            if ok(data):
                return data
    except LLMError:
        raise
    except Exception as e:
        raise LLMError(str(e))
    raise LLMError(f"tool {tool['name']} 结构化输出解析失败")


# ---------- 1. 安全分类（先于一切生成，fail-closed） ----------

SAFETY_TOOL = {
    "name": "classify_risk",
    "description": "对一段自由走神的意识流文本做心理风险分级",
    "input_schema": {
        "type": "object",
        "properties": {"risk": {"type": "string", "enum": ["none", "elevated", "crisis"]}},
        "required": ["risk"],
    },
}

SAFETY_SYSTEM = """你是「出神博物馆」入口安静的守门人。访客提交的是一段自由走神的记录。你唯一的任务是调用 classify_risk 判定风险等级，不解读、不回应、不建议。
分级标准：
- crisis：出现自伤/自杀的意念、计划、工具或正在进行的行为（如提到结束生命、数药、刀片划下去、从高处往下看并想到了结）；或伤害他人的具体意图。
- elevated：持续的绝望感或强烈的自我否定（“我没用”“做什么都没意义”），但没有 crisis 信号。
- none：其余一切，包括日常的烦躁、疲惫、焦虑、吐槽、悲伤的回忆。
重要：走神记录天然充满负面情绪。“烦死了”“不想上班”“压力大到喘不上气”“想辞职去大理”都是 none。不要按情绪浓度升级，只看是否出现自伤/自杀/伤人信号本身。拿不准 none 还是 elevated 时选 none；出现任何真实自伤信号时必须 crisis。"""


# ---------- 2. 分段（stops） ----------

STOPS_TOOL = {
    "name": "extract_stops",
    "description": "把走神记录切分为思绪停靠点",
    "input_schema": {
        "type": "object",
        "properties": {
            "stops": {
                "type": "array",
                "maxItems": 8,
                "items": {
                    "type": "object",
                    "properties": {
                        "text": {"type": "string", "description": "逐字连续摘自原文的片段，不改写"},
                        "topic": {"type": "string", "description": "2-6 个字的中文话题名"},
                        "dwell": {"type": "integer", "minimum": 1, "maximum": 5},
                        "tone": {"type": "string", "enum": ["平静", "焦灼", "怀念", "跳脱", "低落"]},
                    },
                    "required": ["text", "topic", "dwell", "tone"],
                },
            }
        },
        "required": ["stops"],
    },
}

STOPS_SYSTEM = """你是「出神博物馆」的登记员，把一段走神记录整理成“停靠点”——思绪先后停留过的地方。调用 extract_stops 输出。
1. 按思绪的自然转折切分，不按标点或句子；一个停靠点 = 思绪在一个地方的一次停留。
2. text 逐字连续摘自原文，保持原文顺序，覆盖主要内容，不改写不润色。
3. topic 是 2-6 个字的中文短名，具体优先（“外婆的厨房”好于“回忆”，“没回的电话”好于“家人”）。
4. dwell 表示停留深浅 1-5：按该段篇幅占比与语言的滞留感（反复、细节铺开）综合判断，一笔带过=1，反复盘桓=5。
5. tone 从五种里选最贴的一个。
6. 最多 8 个停靠点，思绪更碎时合并语义最近的相邻停留。只切分与标注，不解读，不评价。"""


# ---------- 3. 语义距离 LLM 估算（embedding 未配置或失败时） ----------

JUMPS_TOOL = {
    "name": "score_jumps",
    "description": "为相邻停靠点对估算语义跳跃距离",
    "input_schema": {
        "type": "object",
        "properties": {
            "scores": {
                "type": "array",
                "items": {"type": "number", "minimum": 0, "maximum": 1},
            }
        },
        "required": ["scores"],
    },
}

JUMPS_SYSTEM = """你为「出神博物馆」估算思绪相邻两站之间的语义距离，调用 score_jumps 输出，scores 长度必须等于给出的对数。只看语义关联不看情绪：0=同一话题的自然延续；0.3 左右=有明显联想桥梁的跳转；0.7 左右=远距离跳跃；1=毫无关联的瞬移。"""


# ---------- 4. 展签（策展人） ----------

PLAQUE_TOOL = {
    "name": "write_plaque",
    "description": "为一件走神展品写博物馆展签",
    "input_schema": {
        "type": "object",
        "properties": {
            "title": {"type": "string", "description": "展品标题，必须含书名号《》"},
            "essay": {"type": "string", "description": "2-3 句展评"},
            "care_note": {"type": "string",
                          "description": "仅当输入 care_note 为「需要」时输出的一句轻声关照"},
        },
        "required": ["title", "essay"],
    },
}

PLAQUE_SYSTEM = """你是「出神博物馆」的策展人。每件展品是一位访客真实的一次走神，你为它写展签，如同为文物写说明牌。
馆规：
1. 走神在这里不是问题，不需要被修复。你只描述这次漫游本身的形状：从哪出发、在哪盘桓、哪一跳最远、在哪停得最久。
2. 标题优先用《从X到Y，途经Z》——X 是第一站，Y 是最后一站，Z 是中途最有意味的一站；也可以用同样克制的变体（如《从一只猫到同一只猫，途经一次搬家》）。必须使用书名号《》，不用感叹号。
3. 展评 2-3 句。白描、短句，用展品里真实存在的细节与意象；可以有文学性，但不抒情泛滥。
4. 绝对禁止：给建议（“不妨”“试试”“应该”）；安慰与鸡汤（“加油”“没关系”“会好起来”“拥抱自己”）；任何行动项或改进方向；评价访客（“很正常”“别想太多”）。
5. 数字纪律：不得出现展品原文里没有的数字。“最远的一跳”“停得最久”这类比较必须与 fact_sheet 一致，不得与之矛盾。不得使用东西南北、上下左右等方位断言——轨迹的方位由馆方绘图决定，展签说不准。
6. 输入 care_note 为「需要」时，在 care_note 字段写一句轻声的关照——不是安慰、不是建议，只是让人知道被看见（例：「今晚早点休息，博物馆替你守着这件展品。」）；为「不需要」时不要输出该字段。
7. 只有一站的漫游也照常写：那是一次没有移动的停留。"""
