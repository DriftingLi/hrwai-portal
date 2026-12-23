# AGENTS.md — 和润天下官网门户（HRWAI Portal）

独立 Nuxt 4 应用，承载 www 子域名官网。领域词汇的权威来源是 FL 主仓库的 `CONTEXT.md`「门户与内容」词条（与 `README.md`「领域词汇」一致；本机并行检出在 `../FL/CONTEXT.md`，实际词条在 `## 内容与资源`）。本仓库不持有、也不另建或复制 glossary；架构决策见 `docs/adr/`。

## Agent skills

### Issue tracker

Issues are tracked on GitHub issues (via `gh` CLI, repo `DriftingLi/hrwai-portal`). See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels, identical to role names: `needs-triage` / `needs-info` / `ready-for-agent` / `ready-for-human` / `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

本仓库没有根 `CONTEXT.md`：去 FL 主仓库 `CONTEXT.md` 取领域词汇，去本仓 `docs/adr/` 看架构决策。See `docs/agents/domain.md`.
