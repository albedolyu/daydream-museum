# 出神博物馆 · Daydream Museum

[![CI](https://github.com/albedolyu/daydream-museum/actions/workflows/ci.yml/badge.svg)](https://github.com/albedolyu/daydream-museum/actions/workflows/ci.yml)

| 夜间大厅 | 出神室 |
| --- | --- |
| ![出神博物馆夜间大厅](docs/screenshots/daydream-home.png) | ![出神室记录界面](docs/screenshots/daydream-wander.png) |

> 把一段没有目的的走神，做成一件可以回看的个人展品。

出神博物馆是一个面向普通用户的 AI 产品原型。它不纠正注意力，也不把情绪包装成效率问题；访客写下一段意识流，系统将它整理成思绪停靠点、漫游轨迹和一张克制的博物馆展签，最后收藏到个人展品墙。

## 产品命题

大多数 AI 产品都在帮助人更快完成任务。这个项目探索相反的问题：AI 能否在不诊断、不说教、不虚构的前提下，为人类偶尔的心不在焉保留一个安静的位置？

核心体验围绕三条产品原则展开：

- **不修复**：只描述一次思绪漫游的形状，不输出行动建议。
- **可追溯**：停靠点逐字来自原文；最长跳跃、停留与重复话题由确定性规则计算。
- **安全先行**：风险分级早于生成与持久化，危机内容进入固定陪伴流程。

## 用户旅程

1. 访客在夜间博物馆浏览公版艺术、轮值特展与值夜唱片。
2. 进入“出神室”，可以按住说话，也可以直接写下一段意识流。录音只留在当前页面内存中，不上传；要入馆仍需提交文字。
3. 安全门先做风险分级。普通内容继续策展；较高风险内容在 real 模式可由模型附一条克制关照，但当前未强制生成；危机内容改为固定热线陪伴卡。
4. AI 抽取原文停靠点，系统计算语义跳跃和事实表，再生成受规则约束的展签。
5. 展品进入匿名个人展品墙，可导出为 PNG 分享图；跨会话重复出现的话题会形成“第 N 次经过”的执念提示。

## 安全与隐私边界

| 边界 | 当前实现 |
| --- | --- |
| 身份 | 无账号体系；浏览器保存匿名 ID，接口用它隔离个人展品查询，但它不是身份认证。 |
| 录音 | `MediaRecorder` 结果只存在组件内存，刷新即失，不上传后端。 |
| 危机内容 | 风险初筛优先于长度校验和生成；返回固定的 12356 心理援助热线卡片，原文与展品均不落库。 |
| 较高风险 | Mock 模式使用预置关照；real 模式会请求模型返回可选的 `care_note`，但当前未强制非空，缺失时不展示。 |
| 非危机文字 | Real 模式会将提交原文及生成结果写入本地 SQLite。Mock 模式的提交文字仅参与校验、风险分流与样例选择，随后以整套 preset 响应并落库，不保存提交原文。生产化仍需补充正式的身份、加密、删除和保留策略。 |
| 生成约束 | 结构化工具输出、字段校验、原文回退与确定性事实表共同限制模型改写和无依据断言。 |

这是一项交互与 AI 编排原型，不是心理诊断或治疗工具。

## 系统架构

```mermaid
flowchart LR
    A["React / Vite 夜间博物馆"] --> B["FastAPI /api/wander"]
    B --> C{"风险门"}
    C -->|crisis| D["固定陪伴卡\n零落库"]
    C -->|none / elevated| E["停靠点提取"]
    E --> F["语义距离 + 确定性事实表"]
    F --> G["受约束的展签生成"]
    G --> H["跨会话执念匹配"]
    H --> I["SQLite 展品库"]
    I --> A
```

- `frontend/`：React 18、Vite、Tailwind CSS；负责博物馆叙事、录音状态和展品可视化。
- `backend/`：FastAPI 流水线、结构化 LLM 调用、安全规则、执念匹配和 SQLite 持久化；语义距离按 embedding、LLM 估算、确定性中性值逐级降级。
- `evals/`：覆盖 safety、obsession、plaque 三段契约的可重复评测入口。

## Mock 模式

未配置 `ANTHROPIC_API_KEY` 时，项目自动进入 mock 模式：完成风险分流后，系统会用 preset 的 `transcript`、`stops`、`distances` 和 `plaque` 整体替换提交内容，并以这套样例响应和落库。接口路由、SQLite 读写、安全分流和执念计数仍执行真实代码，但 API 与数据库都不保留访客提交原文。这使作品集演示和 CI 不依赖私密凭据或外部调用。Mock 评测只证明链路与规则契约，真实模型的分级和文案质量仍需配置密钥后单独复跑。

如需连接真实模型，可将 `.env.example` 复制为 `.env` 后在本地填写密钥；不要提交 `.env`。

## 本地运行

要求 Python 3.11+ 与 Node.js 22+。

```bash
python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

分别启动后端和前端：

```bash
python -m uvicorn main:app --app-dir backend --port 8702
npm --prefix frontend run dev
```

打开 `http://127.0.0.1:5184`。Windows 也可直接运行 `start.bat` 完成依赖检查与双服务启动。

## 质量门禁

Mock 评测覆盖 17 个链路级断言，包括危机内容零落库、普通内容不过度升级、执念计数与向量匹配、展签禁用语和数字纪律：

```bash
python evals/run_eval.py
```

前端生产构建：

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

GitHub Actions 会在推送与拉取请求上分别运行 mock 评测和前端构建。

## 素材来源与许可

仓库中的馆藏图像均从标明 CC0 或公有领域的馆方 / Wikimedia Commons 页面重新下载；四段录音中三段为公有领域，一段为 CC BY 3.0。逐文件来源、表演者署名、许可链接和修改说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

本仓库未授予项目代码与原创文案的开源许可；公开可见不代表允许复制、修改或再分发。第三方素材继续适用各自列明的条款。
