"""OpenAI embedding 直调（httpx，不装 openai SDK）+ 余弦相似度"""
import math
import os

import httpx


def cosine(a, b):
    """余弦相似度；零向量按 0 处理"""
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def embed_texts(texts):
    """调 text-embedding-3-small，返回向量列表（round 6 位小数）；异常抛出，由调用方降级"""
    resp = httpx.post(
        "https://api.openai.com/v1/embeddings",
        headers={"Authorization": f"Bearer {os.getenv('OPENAI_API_KEY')}"},
        json={"model": "text-embedding-3-small", "input": texts},
        timeout=30,
    )
    resp.raise_for_status()
    data = sorted(resp.json()["data"], key=lambda d: d["index"])
    return [[round(x, 6) for x in d["embedding"]] for d in data]
