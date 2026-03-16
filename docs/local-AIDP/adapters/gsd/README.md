# AIDP → GSD 落地说明（Prompt Launcher）

## 目标
将 `docs/local-AIDP` 的 core/runtime 内容映射到 GSD 执行链路，保证 planner/executor/verifier 可直接消费。

## 映射建议

| AIDP 文档 | GSD 目标工件 / 输入 |
|---|---|
| core/01-项目总览.md | PROJECT 主叙事 |
| core/05-范围与边界.md | REQUIREMENTS 范围边界 |
| core/10-验收标准.md | PHASE 验收与 verifier 对照 |
| core/12-默认假设与待确认问题.md | STATE 的 open questions / assumptions |
| runtime/01-默认假设账本.md | STATE 假设维护 |
| runtime/02-决策日志.md | 决策留痕与审计输入 |
| runtime/03-变更摘要.md | 变更治理与 phase 重排依据 |
| runtime/04-phase-context-Phase-1.md | 当前 Phase 执行上下文 |

## GSD 执行入口建议
1. 先读取：core/01 + core/05 + core/10 + core/12
2. 再读取：runtime 最新记录（尤其变更摘要）
3. 最后按阶段加载工程文档与技能路由

## 执行约束继承
- 继续遵守 Bun-first、WXT+Svelte、资产保护硬约束
- 未通过门禁不得宣称验收完成
- 偏离已定项必须显式标注偏航风险
