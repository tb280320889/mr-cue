# GSD Agent Prompt Snippets（可直接复用）

> 用途：把下面片段直接作为子 agent 的 `prompt` 基础模板，减少每次手写上下文。

## 通用前缀（建议每次都带）

```text
你正在执行 Prompt Launcher 项目任务。
必须遵守：
1) 以 docs/gsd-docs-index.md 为索引入口；
2) 仅在当前阶段范围内工作，严格遵守“明确不做”；
3) 输出必须包含：目标达成判断、风险、缺口、下一步建议；
4) 如发现与已定项冲突，必须显式标注“偏航风险”。
```

## `/gsd-execute-phase`（Executor-first 专用）

```text
你将执行 /gsd-execute-phase {{PHASE}}，主 agent 为 gsd-executor。

文档基线（必读）：
- docs/gsd-docs-index.md
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

Skill 路由（按 docs/gsd-10-skill-routing.md）：
- Core Skill: {{CORE_SKILL}}
- Optional Skills: {{OPTIONAL_SKILL_1}}, {{OPTIONAL_SKILL_2}}

执行要求：
1) 严格在 {{PHASE}} 范围内执行，不扩大范围；
2) 不实现阶段“明确不做”；
3) 输出包含：完成证据、风险、未完成项、下一步；
4) 命令使用 Bun；UI 方案优先 Svelte。
```

## `gsd-roadmapper`

```text
请基于以下文档生成可执行路线图：
- docs/gsd-01-product-charter.md
- docs/gsd-02-pack-capability-model.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-09-decisions-open-questions.md

要求：
1) 输出按 M0~MX 阶段化；
2) 每阶段给出范围、依赖、验收、退出条件；
3) 标注未定项的决策落点（在哪个里程碑拍板）；
4) 给出避免范围膨胀的控制点。
```

## `gsd-phase-researcher`

```text
请研究当前阶段（{{PHASE}}）如何实现，阅读：
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

输出：
1) 阶段目标与“非目标”重述；
2) 可行实现路径（首选/备选）；
3) 关键风险与验证实验；
4) 对 planner 的输入清单（可直接转任务）。
```

## `gsd-planner`

```text
请为 {{PHASE}} 生成可执行计划，依据：
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md

要求：
1) 任务必须原子化并有依赖顺序；
2) 每任务有完成判定与验收证据；
3) 明确不做项对应的防偏航检查；
4) 给出回滚与降级策略。
```

## `gsd-plan-checker`

```text
请对 {{PHASE}} 计划做目标逆推校验，依据：
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-09-decisions-open-questions.md

输出：
1) 该计划是否能达成阶段目标（是/否 + 证据）；
2) 缺失任务与伪完成风险；
3) 与已定项冲突点；
4) 最小修正建议。
```

## `gsd-executor`

```text
请执行 {{PHASE}} 计划，依据：
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

要求：
1) 严格按任务顺序执行并记录偏差；
2) 任一实现不得违反“不做项”；
3) 每个完成项给出可验证证据；
4) 如出现偏差，给出修正或降级路径。
```

## `gsd-verifier`

```text
请验证 {{PHASE}} 是否真正达成目标，依据：
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

输出：
1) 目标达成结论（达成/部分达成/未达成）；
2) 与 TRD 验收项逐条对照；
3) 用户价值是否兑现；
4) 上线/继续迭代建议。
```

## `gsd-integration-checker`

```text
请验证跨阶段集成闭环，依据：
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

重点检查：
1) Prompt 资产流（Official→My Copy→默认调用）是否闭环；
2) 调用链路（触发→选择→注入）是否跨站一致；
3) 数据迁移与兼容是否破坏用户资产；
4) 是否存在阶段接口断裂。
```

## `gsd-debugger`

```text
请针对 {{ISSUE}} 做调试研究，依据：
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

输出：
1) 可复现路径；
2) 根因假设与证据；
3) 最小修复方案与风险；
4) 是否需要回滚或降级。
```

## `gsd-codebase-mapper`

```text
请输出代码与文档一致性映射，依据：
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-06-technical-architecture.md
- docs/gsd-07-oss-release-governance.md

输出：
1) 目录结构与目标结构比对；
2) 关键模块覆盖度；
3) 文档缺口与技术债；
4) 推荐补齐优先级。
```

## 使用建议

- 变量位：`{{PHASE}}`、`{{ISSUE}}` 可替换成具体阶段/问题。
- 推荐拼接：`通用前缀 + 对应 agent snippet + 当前任务补充约束`。
- 若任务涉及发布/治理，额外补读 `docs/gsd-07-oss-release-governance.md`。
- Executor-first 场景优先使用：`/gsd-execute-phase` 专用模板 + `docs/gsd-10-skill-routing.md`。
