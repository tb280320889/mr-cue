# Prompt Launcher

## What This Is

Prompt Launcher 是一个面向 ChatGPT / Gemini / Claude 的极简 Chrome 扩展，让用户在最少操作下调用少量高频、精品、可迭代的 prompts。它强调“快速起手 + 质量稳定”，把重复的起手表达沉淀为可持续演进的内容资产。目标用户是高频使用 Web LLM 的知识工作者，尤其是重视理解、设计、诊断和表达质量的人。

## Core Value

用户可以在任一目标站点用最低摩擦快速发出高质量起手 Prompt，同时长期保有自己的 Prompt 资产且不被官方自动覆盖。

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 用户可在 ChatGPT / Gemini / Claude 快速触发并注入高频 Prompt
- [ ] 用户可在 Lite / Full / Pro 分层中选择合适 Prompt，降低起手心智负担
- [ ] 用户首次编辑或首次修改 trigger 时自动生成 `My Copy`
- [ ] 用户可长期编辑并保存 `My Copy`，且不会被 Official 自动覆盖
- [ ] 用户可管理 trigger / alias，并在冲突时收到最小复杂度提示
- [ ] 用户可在轻量资产页查看、预览、编辑、切换默认版本
- [ ] 用户可导出与导入个人 Prompt 备份

### Out of Scope

- 重型 Prompt 管理平台 — 偏离“极简 Launcher”定位并显著增加维护负担
- 复杂变量模板系统 — 首阶段不引入高认知负担能力
- 团队协作、账号体系、云同步 — 非 P0 核心价值，延后评估
- 复杂版本树与复杂权限系统 — 会破坏轻量体验与实现节奏
- 花哨 UI 与复杂动画 — 不服务核心目标“快速稳定调用”
- 大规模站点覆盖与 Pack 扩张 — 当前聚焦三站点与四类高频任务

## Context

- 当前仓库已有明确产品文档体系：`docs/local-AIDP/core/01-项目总览.md`、`docs/local-AIDP/core/06-业务规则与关键对象.md`、`docs/local-AIDP/core/05-范围与边界.md`。
- 产品边界已经较清晰：不是重平台，而是围绕高频调用效率与 Prompt 资产保护的轻量扩展。
- 当前规则主轴：`Pack × Level × Version`，其中 `Official / My Copy` 是资产主权核心。
- 首阶段关键用户价值：10 秒理解用途，1 分钟完成首次成功调用；老用户形成肌肉记忆。
- 触发策略走最小复杂度路线：冲突直接提示修改，不建立复杂优先级系统。
- 路线图基线已切换为 `Phase 0..7`，后续规划需严格对齐阶段验收口径（历史 `M0~MX` 仅作对照）。

## Constraints

- **Tech stack**: Bun-first + WXT + Svelte — 与现有工程方向和文档基线保持一致
- **Product scope**: 极简 Launcher，不扩展为重型管理平台 — 保障交付聚焦与体验一致性
- **Compatibility**: 首发聚焦 ChatGPT / Gemini / Claude 三站点 — 优先保证主流程稳定可用
- **Data ownership**: `My Copy` 不可被 Official 自动覆盖 — 保护用户长期 Prompt 资产
- **Complexity control**: Trigger 冲突处理采用提示修改策略 — 避免过早引入复杂优先级系统
- **Language strategy**: 首发 `zh-CN` + `en` — 降低多语言维护复杂度并覆盖核心用户

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 产品定位为“极简 Prompt Launcher” | 聚焦高频调用效率，避免平台化膨胀 | — Pending |
| 采用 `Pack × Level × Version` 资产模型 | 兼顾可用性、可维护性与可演进性 | — Pending |
| 首次编辑或首次改 trigger 自动生成 `My Copy` | 降低资产保护门槛，减少误操作风险 | — Pending |
| Trigger 冲突采用最小规则（提示修改） | 以最低复杂度实现可控冲突处理 | — Pending |
| 首发语言限定 `zh-CN` 与 `en` | 平衡覆盖范围与维护成本 | — Pending |

---
*Last updated: 2026-03-13 after initialization*
