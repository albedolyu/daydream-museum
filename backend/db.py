"""SQLite 存储层：sessions 单表；crisis 会话不入库（由 pipeline 保证不调 save）"""
import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path

# eval 用 DB_PATH 环境变量指向临时库
DB_PATH = os.getenv("DB_PATH", str(Path(__file__).parent / "museum.db"))


def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = _connect()
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS sessions (
              id          TEXT PRIMARY KEY,
              anon_id     TEXT NOT NULL,
              created_at  TEXT NOT NULL,
              transcript  TEXT NOT NULL,
              stops_json  TEXT NOT NULL,
              plaque_json TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_anon ON sessions(anon_id, created_at DESC);
        """)
        conn.commit()
    finally:
        conn.close()


def save_session(anon_id, transcript, stops_data, plaque_data):
    """入库一件展品，返回 (id, created_at)"""
    sid = uuid.uuid4().hex
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    conn = _connect()
    try:
        conn.execute(
            "INSERT INTO sessions (id, anon_id, created_at, transcript, stops_json, plaque_json)"
            " VALUES (?,?,?,?,?,?)",
            (sid, anon_id, created_at, transcript,
             json.dumps(stops_data, ensure_ascii=False),
             json.dumps(plaque_data, ensure_ascii=False)))
        conn.commit()
    finally:
        conn.close()
    return sid, created_at


def get_session(session_id):
    conn = _connect()
    try:
        return conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
    finally:
        conn.close()


def list_sessions(anon_id):
    """该 anon_id 全部会话，created_at 倒序"""
    conn = _connect()
    try:
        return conn.execute(
            # created_at 秒级精度，同秒并列用 rowid 兜底保证新展品在前
            "SELECT * FROM sessions WHERE anon_id = ? ORDER BY created_at DESC, rowid DESC",
            (anon_id,)).fetchall()
    finally:
        conn.close()


def get_history_stops(anon_id):
    """执念检测用：该 anon_id 历史各 session 的 stops（topic + embedding）"""
    history = []
    for row in list_sessions(anon_id):
        stops = json.loads(row["stops_json"])["stops"]
        history.append({
            "session_id": row["id"],
            "stops": [{"topic": s["topic"], "embedding": s.get("embedding")} for s in stops],
        })
    return history


def to_exhibit(row, is_sample=False):
    """DB 行 → 对外 Exhibit 结构（剥掉 embedding）"""
    stops_data = json.loads(row["stops_json"])
    plaque_data = json.loads(row["plaque_json"])
    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "transcript": row["transcript"],
        "stops": [{"text": s["text"], "topic": s["topic"], "dwell": s["dwell"], "tone": s["tone"]}
                  for s in stops_data["stops"]],
        "distances": stops_data["distances"],
        "distances_estimated": stops_data["distances_estimated"],
        "plaque": {"title": plaque_data["title"], "essay": plaque_data["essay"],
                   "care_note": plaque_data.get("care_note")},
        "obsession": plaque_data.get("obsession"),
        "is_sample": is_sample,
        "mock": plaque_data.get("mock", False),
    }
