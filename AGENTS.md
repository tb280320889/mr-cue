# AGENTS.md

## Scope

本文件作用域：仓库根目录及其全部子目录。

## Project Context

- 项目：`Prompt Launcher`（Chrome Extension）
- GSD 总入口：`docs/gsd-docs-index.md`

## Instruction Priority

1. system / developer / user 指令
2. 本 `AGENTS.md`
3. 其他项目文档
4. - **P0 决策策略**：上下文足够时，agent 直接给默认方案并执行；不要为形式化讨论打断用户。

如文档间冲突，以 `docs/gsd-docs-index.md` 链接的拆分文档为当前执行基线。

## Must-Read Baseline (All Agents)

1. `docs/gsd-docs-index.md`
2. `docs/gsd-01-product-charter.md`
3. `docs/gsd-03-prompt-asset-rules.md`
4. `docs/gsd-04-roadmap-m0-mx.md`
5. 按任务补读：`docs/gsd-05~10`、`docs/gsd-agent-prompt-snippets.md`

## Skill Routing Policy (Executor-first)

- 默认执行入口：`/gsd-execute-phase <N>`，主 agent 视为 `gsd-executor`。
- Skill 注入规则以 `docs/gsd-10-skill-routing.md` 为准。
- 工程类阶段（M2/M3/M4/MX）默认加载 `wxt-browser-extensions`。
- 避免上下文过载：每次最多 `1 个核心 skill + 2 个条件 skill`。
- 条件 skill 根据任务类型选择（测试/安全/发布），禁止无差别全量注入。

## Non-Negotiable Constraints

- 不将产品扩展为重型 Prompt 管理平台。
- 不实现首阶段明确不做项（复杂变量模板、团队协作、账号体系、云同步、复杂版本树、复杂权限）。
- 任何实现必须保护用户资产：`My Copy` 不可被官方自动覆盖。
- Trigger 规则保持最小复杂度（冲突提示修改，不做复杂优先级系统）。

## Working Rules

- 做规划/执行/验证前，先声明当前里程碑（`M0~MX`）与对应 TRD 范围。
- 输出计划时必须包含：目标、范围、非目标、验收、风险、回滚/降级。
- 代码改动遵循“最小必要改动”，避免无关重构。
- 若发现与已定项冲突，必须显式标注“偏航风险”。

## Documentation Rules

- 涉及里程碑或验收变化：同步更新 `docs/gsd-04-roadmap-m0-mx.md` 与 `docs/gsd-05-trd-by-milestone.md`。
- 涉及 Prompt 资产/版本/trigger 变化：优先更新 `docs/gsd-03-prompt-asset-rules.md`。
- 新增 GSD 文档后，必须在 `docs/gsd-docs-index.md` 注册。

## Package manager policy

This repo is Bun-first.
Do not suggest npm, pnpm, or yarn commands unless explicitly required by the project or requested by the user.
When translating upstream docs, convert commands to Bun equivalents.
