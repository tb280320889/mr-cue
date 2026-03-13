# GSD-10 Skill 路由策略（Executor-first）

> 场景：你主要使用 `/gsd-execute-phase <N>`，并以 `gsd-executor` 为主 agent。

## TL;DR

- 默认采用“分层注入”：先文档基线，再阶段文档，再 skill。
- 工程阶段（M2/M3/M4/MX）默认强制加载 `wxt-browser-extensions`。
- 为避免上下文过载：`1 个核心 skill + 最多 2 个条件 skill`。

## 1. 默认技术栈（项目约束）

- 包管理与脚本：`Bun` 优先
- 前端 UI：`Svelte` 优先
- 扩展框架：`WXT + Manifest V3`

## 2. 上下文注入分层（不多不少）

### L0：全局基线（每次必带）

- `docs/gsd-docs-index.md`
- `docs/gsd-01-product-charter.md`
- `docs/gsd-03-prompt-asset-rules.md`
- `docs/gsd-04-roadmap-m0-mx.md`

### L1：阶段文档（按当前 phase）

- `docs/gsd-05-trd-by-milestone.md`（当前阶段部分）
- 涉及工程实现时：`docs/gsd-06-technical-architecture.md`
- 涉及发布治理时：`docs/gsd-07-oss-release-governance.md`

### L2：核心 skill（最多 1 个）

- 工程类任务默认：`wxt-browser-extensions`

### L3：条件 skill（最多 2 个）

- `security-review`：权限、隐私、输入处理、外部消息
- `tdd-workflow`：新增核心逻辑、重构、缺陷修复
- `e2e-testing`：多站点主流程、注入链路回归
- `deployment-patterns`：发布、打包、商店提审流程

### L4：任务局部上下文（可选）

- 当前 issue、PR 变更说明、复现步骤、报错日志

## 3. Phase → Skill 路由矩阵

| Phase | 核心 skill | 条件 skill（按需） | 重点规则前缀 |
|---|---|---|---|
| `M0` | 无 | 无 | 无 |
| `M1` | 无（内容阶段） | `tdd-workflow`（若有脚本/校验） | 无 |
| `M2` | `wxt-browser-extensions` | `tdd-workflow`, `security-review` | `svc-`, `inject-`, `msg-`, `store-` |
| `M3` | `wxt-browser-extensions` | `tdd-workflow`, `security-review` | `store-`, `msg-`, `ui-`, `manifest-` |
| `M4` | `wxt-browser-extensions` | `e2e-testing`, `security-review` | `inject-`, `msg-`, `ui-`, `manifest-`, `bundle-` |
| `M5` | 按代码改动决定 | `deployment-patterns`, `security-review` | `manifest-`, `bundle-` |
| `M6` | 按代码改动决定 | `deployment-patterns`, `security-review` | `manifest-`, `bundle-` |
| `MX` | `wxt-browser-extensions`（工程改动时） | 按改动类型动态组合 | 按模块选前缀 |

## 4. 自定义 skill 接入规范

当前已安装：`/.agents/skills/wxt-browser-extensions`。

接入要求：

- 引用 skill 时要明确“本次只采用哪些前缀规则”。
- 不要把 49 条规则全量灌入每次上下文。
- 输出中至少给出 2-5 条“已应用规则 ID + 落地位置”。

## 5. `/gsd-execute-phase` 推荐注入模板

```text
执行阶段：{{PHASE}}
主 agent：gsd-executor

请先加载文档：
- docs/gsd-docs-index.md
- docs/gsd-01-product-charter.md
- docs/gsd-03-prompt-asset-rules.md
- docs/gsd-04-roadmap-m0-mx.md
- docs/gsd-05-trd-by-milestone.md
- docs/gsd-06-technical-architecture.md

请应用 skills：
- Core: {{CORE_SKILL}}
- Optional: {{OPTIONAL_SKILL_1}}, {{OPTIONAL_SKILL_2}}

执行约束：
1) 严格遵守当前阶段“明确不做”；
2) 如与已定项冲突，显式标注偏航风险；
3) 输出必须包含：完成证据、风险、未完成项、下一步；
4) 使用 Bun 命令，不使用 npm/pnpm/yarn。
```

## 6. Bun + Svelte 执行约束

- 所有安装/脚本命令优先使用 `bun`。
- 上游文档若给 `pnpm` 命令，执行时转换为 Bun 等价命令。
- UI 方案默认走 `Svelte`，除非需求明确要求其他框架。
