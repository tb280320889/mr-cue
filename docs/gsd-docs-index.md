# GSD 文档索引（由《设计母稿 v1》拆分）

> 来源：`docs/设计母稿.md`
> 用途：给不同 GSD agent 提供最小必要阅读路径，降低上下文噪音，提升阶段执行效率。

## TL;DR

- 这是 GSD 入口文档：先看它，再按 agent 职责阅读子文档。
- `01/03/04/05/06` 是执行闭环核心，`07/08/09` 是治理与协作补充。
- 已提供“agent 必读/选读矩阵 + 母稿映射 + 维护规则”，可直接用于计划与执行编排。

## 1. 文档清单

0. [`docs/gsd-agent-prompt-snippets.md`](./gsd-agent-prompt-snippets.md)
0.1 [`docs/gsd-10-skill-routing.md`](./gsd-10-skill-routing.md)
1. [`docs/gsd-01-product-charter.md`](./gsd-01-product-charter.md)
2. [`docs/gsd-02-pack-capability-model.md`](./gsd-02-pack-capability-model.md)
3. [`docs/gsd-03-prompt-asset-rules.md`](./gsd-03-prompt-asset-rules.md)
4. [`docs/gsd-04-roadmap-m0-mx.md`](./gsd-04-roadmap-m0-mx.md)
5. [`docs/gsd-05-trd-by-milestone.md`](./gsd-05-trd-by-milestone.md)
6. [`docs/gsd-06-technical-architecture.md`](./gsd-06-technical-architecture.md)
7. [`docs/gsd-07-oss-release-governance.md`](./gsd-07-oss-release-governance.md)
8. [`docs/gsd-08-collaboration-template.md`](./gsd-08-collaboration-template.md)
9. [`docs/gsd-09-decisions-open-questions.md`](./gsd-09-decisions-open-questions.md)

说明：`gsd-agent-prompt-snippets` 提供可直接复用的 agent 调用模板；`gsd-10-skill-routing` 规定阶段化 skill 注入策略。

## 2. Agent 阅读索引（最小集）

| GSD Agent | 必读 | 选读 | 主要输出关注点 |
|---|---|---|---|
| `gsd-roadmapper` | 01, 02, 03, 04, 09 | 07 | 路线图阶段划分、边界控制、里程碑验收定义 |
| `gsd-project-researcher` | 01, 02, 03, 06 | 04, 07 | 生态研究与方案对齐，避免偏离产品边界 |
| `gsd-phase-researcher` | 01, 03, 04, 05, 06 | 02 | 单阶段实现研究，识别风险与依赖 |
| `gsd-planner` | 01, 03, 04, 05 | 06, 09 | 阶段任务拆解、范围声明、验收可执行化 |
| `gsd-plan-checker` | 01, 03, 04, 05 | 09 | 目标逆推检查：计划是否真的达成阶段目标 |
| `gsd-executor` | 03, 04, 05, 06 | 01, 09 | 严守不做项、按里程碑交付、保持兼容性 |
| `gsd-verifier` | 01, 03, 04, 05, 06 | 07 | 目标达成验证、资产与功能一致性验证 |
| `gsd-integration-checker` | 03, 04, 05, 06 | 01 | 跨阶段链路闭环与多站点主流程打通 |
| `gsd-debugger` | 03, 05, 06 | 04 | 故障定位、回退策略、数据与注入链路排查 |
| `gsd-codebase-mapper` | 04, 06, 07 | 01, 03 | 代码结构与文档目标一致性映射 |
| `gsd-research-synthesizer` | 01, 02, 03, 04 | 09 | 研究结果归一到产品边界与路线图 |

## 3. 里程碑执行推荐阅读顺序

1. 先读 01（产品定义）
2. 再读 03（Prompt 资产规则）
3. 再读 04（里程碑总览）
4. 对当前阶段读 05（对应 TRD）
5. 涉及工程实现时补读 06（技术路线）
6. 涉及开源/发布时补读 07（治理与发布）

## 4. 母稿章节映射

- 母稿 `1-4` → `gsd-01`
- 母稿 `5` → `gsd-02`
- 母稿 `6-10` → `gsd-03`
- 母稿 `13` + `19` → `gsd-04`
- 母稿 `14` → `gsd-05`
- 母稿 `11` + `16` → `gsd-06`
- 母稿 `15` + `17` + `18` + `M5/M6` → `gsd-07`
- 母稿 `12` → `gsd-08`
- 母稿 `20` + `21` → `gsd-09`

## 5. 维护规则

- 原则：先更新子文档，再回写本索引的链接与阅读映射。
- 阶段变更：涉及里程碑或验收口径变化时，`gsd-04` 与 `gsd-05` 必须同步。
- 规则变更：涉及 Prompt 资产、版本、trigger、迁移策略时，`gsd-03` 必须优先更新。
