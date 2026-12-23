# Domain Docs

Engineering skills 探索 codebase 时，应如何消费这个 repo 的 domain documentation。

## Before exploring, read these

- **领域词汇：FL 主仓库的 `CONTEXT.md`**，也就是 `README.md`「领域词汇」所指的「门户与内容」词条。本机并行检出在 **`../FL/CONTEXT.md`**（相对本仓库根）。2026-12-23 核对时，FL 的 `CONTEXT.md` 没有名为「门户与内容」的小节标题，门户词条实际在 **`## 内容与资源`**（如「内容精选（featured content）」「阅读量（view count）」）；按词条内容取词，不要停在一个不存在的标题上。
- **本仓库的 `docs/adr/`**：读取与官网门户、以及你即将处理区域相关的 ADRs。ADR-0003 记的是历史首屏方案，先看它的「当前状态」再看后续决策。

**本仓库没有根 `CONTEXT.md` 或 `CONTEXT-MAP.md`，也不另建第二份 glossary。** 不要因为本仓没有这些文件就当作「没有 glossary」而静默跳过，也不要把它们当作已读；领域词汇只去 FL 主仓库取，不要从门户的 UI 文案反推定义，不把 FL glossary 复制进本仓。若本机没有 FL 主仓库检出，去 FL 主仓库 `CONTEXT.md` 的上述词条读取；仍不可得时说明缺口并询问，不要编造定义或 URL。

## File structure

本仓库是官网门户的独立仓库，只有自己的 ADRs；领域词汇在旁边的 FL 主仓库，不在本仓：

```
hrwai-portal/                          ← 本仓库
├── AGENTS.md
├── docs/agents/domain.md
└── docs/adr/                          ← 本仓库的架构决策

../FL/                                 ← FL 主仓库（独立 repo）
└── CONTEXT.md                         ← 领域词汇；门户词条在 `## 内容与资源`
```

## Use the glossary's vocabulary

当你的输出命名某个 domain concept 时（issue title、refactor proposal、hypothesis、test name），使用 FL 主仓库 `CONTEXT.md` 中定义的 term。不要漂移到 glossary 明确避免的 synonyms。

如果你需要的概念还不在 glossary 中，这是一个信号：要么你正在发明项目没有使用的语言（重新考虑），要么确实存在缺口。记下缺口并按 FL 主仓库的流程处理，不在门户仓新建 glossary。

## Flag ADR conflicts

如果你的输出与现有 ADR 矛盾，明确指出，而不是静默覆盖：

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_
