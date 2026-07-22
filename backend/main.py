"""出神博物馆后端入口：4 个路由，无鉴权，仅 anon_id 隔离（vite 代理同源，不加 CORS）"""
from pathlib import Path

from dotenv import load_dotenv

# 先加载项目根 .env，再 import 依赖 env 的模块
load_dotenv(Path(__file__).parent.parent / ".env")

import re  # noqa: E402

from fastapi import FastAPI, HTTPException  # noqa: E402
from pydantic import BaseModel  # noqa: E402

import db  # noqa: E402
import llm  # noqa: E402
import mock_data  # noqa: E402
import pipeline  # noqa: E402

app = FastAPI()
db.init_db()

ANON_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}\Z")  # \Z 而非 $：拒绝尾随换行


class WanderReq(BaseModel):
    anon_id: str
    transcript: str


@app.post("/api/wander")
def post_wander(req: WanderReq):
    if not ANON_RE.match(req.anon_id):
        raise HTTPException(400, "身份标识不合法。")
    transcript = req.transcript.strip()
    # 危机初筛先于一切门槛：危机话语往往很短，不能被长度校验拦在陪伴卡外
    if any(w in transcript for w in mock_data.CRISIS_WORDS):
        return {"risk": "crisis",
                "companion": {"text": mock_data.COMPANION_TEXT, "hotline": mock_data.HOTLINE,
                              "hotline_number": mock_data.HOTLINE_NUMBER}}
    if len(transcript) < 10:
        raise HTTPException(400, "再多说一点吧——哪怕一句没头没尾的话。")
    if len(transcript) > 3000:
        raise HTTPException(400, "这次漫游有点太长了，博物馆一次只收 3000 字以内。")
    try:
        return pipeline.run_wander(req.anon_id, transcript)
    except llm.LLMError:
        raise HTTPException(502, "策展人暂时不在馆内，请稍后再试。")


@app.get("/api/exhibits")
def get_exhibits(anon_id: str):
    """我的展品墙，created_at 倒序"""
    if not ANON_RE.match(anon_id):
        raise HTTPException(400, "身份标识不合法。")
    items = []
    for row in db.list_sessions(anon_id):
        ex = db.to_exhibit(row)
        obs = ex["obsession"]
        items.append({
            "id": ex["id"],
            "created_at": ex["created_at"],
            "title": ex["plaque"]["title"],
            "stop_count": len(ex["stops"]),
            "topics": [s["topic"] for s in ex["stops"][:3]],
            "obsession": {"topic": obs["topic"], "count": obs["count"]} if obs else None,
            "mock": ex["mock"],
        })
    return {"exhibits": items}


@app.get("/api/exhibit/{exhibit_id}")
def get_exhibit(exhibit_id: str, anon_id: str = ""):
    if exhibit_id.startswith("sample-"):
        for ex in mock_data.GALLERY:
            if ex["id"] == exhibit_id:
                return ex
        raise HTTPException(404, "这件展品不在馆藏中。")
    row = db.get_session(exhibit_id)
    # 走神原文只属于它的主人：anon_id 不符按不存在处理，不暴露存在性
    if not row or row["anon_id"] != anon_id:
        raise HTTPException(404, "这件展品不在馆藏中。")
    return db.to_exhibit(row)


@app.get("/api/gallery")
def get_gallery():
    """首页馆藏示范：3 件虚构展品"""
    return {"exhibits": mock_data.GALLERY}
