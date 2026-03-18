# Phase 04: Trigger Management - Research

**Researched:** 2026-03-18  
**Domain:** WXT + Svelte options workspace 下的 trigger/alias 规则与冲突阻断  
**Confidence:** HIGH

<user_constraints>
## User Constraints (from 04-CONTEXT.md)

### Locked Decisions
- 主触发词是单 token（不允许空格短语）。
- 触发匹配大小写不敏感，统一大小写折叠比较。
- 主触发词长度 2-32。
- 主触发词字符集仅允许字母、数字、下划线、`-`、`.`、`:`。
- alias 上限 3 个。
- alias 保存前清理空字符串与纯空白项。
- 同一 Prompt 内 alias 去重大小写不敏感。
- alias 不可与本 Prompt 主触发词重复（大小写不敏感）。
- 冲突检查是全局范围（跨语言、跨 Prompt）。
- 冲突覆盖主词-主词、主词-alias、alias-alias。
- 冲突提示必须显示冲突项与所属 Prompt 名称。
- 提供 2-3 条明确修复建议。
- 交互采用失焦即存（on blur save）。
- 保存成功轻量反馈（短 toast + 字段状态已保存）。
- 保存失败保留输入并就地标注错误。
- 主触发词与 alias 分开提交（字段级提交）。

### Deferred Ideas (OUT OF SCOPE)
- None.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TRIG-01 | User can set one primary trigger per prompt | 提供主触发词规范化与合法性校验、字段级失焦提交 |
| TRIG-02 | User can set a small alias list per prompt | 提供 alias 清洗、去重、上限控制（3） |
| TRIG-03 | User is blocked from saving conflicting trigger or alias values and shown resolution guidance | 提供全局冲突检测、阻断保存、结构化冲突详情与建议 |
</phase_requirements>

## Summary

当前仓库已经具备 Trigger Management 的最佳落点：`options/App.svelte` + `prompt-assets/commands.ts`。最稳妥方案是把规则与冲突判定沉淀到 feature 纯函数模块，再由命令层统一接入，最后由 options 做字段级 onBlur 提交和错误呈现。这样能复用现有 Phase 02/03 的 selector/command 模式，避免把业务规则散到 UI。

**Primary recommendation:**
1. 新增 `trigger-rules.ts` 固化输入规则（TRIG-01/02）。
2. 新增 `trigger-conflicts.ts` 固化全局冲突检测与指导建议（TRIG-03）。
3. 在 `updatePromptForWorkspace` 接入阻断逻辑；UI 只消费结构化结果。

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| WXT | ^0.20.18 | 扩展架构与 storage 运行时 | 项目既有标准 |
| Svelte | ^5.53.7 | options 表单交互 | 当前 UI 主栈 |
| WXT storage.defineItem | WXT 内置 | trigger/alias 持久化依托 personal assets item | 已有 versioned item 模式 |
| @mr-cue/shared | workspace:* | PromptAsset/Record 类型统一 | 避免模型漂移 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest | ^4.1.0 | 规则与冲突纯函数测试 | 先锁规则后接 UI |
| Playwright | ^1.58.2 | options 真实 onBlur 保存与冲突阻断路径 | 锁最终用户行为 |

## Architecture Patterns

### Pattern 1: Rule-first pure functions
- `normalizePrimaryTrigger` / `normalizeAliases` / `validateTriggerInput` 放在 feature 层。
- command 层调用后再写 storage；UI 不直接做规则判定。

### Pattern 2: Global conflict index
- 基于 official + personal 的统一 records 生成占用索引。
- 比较统一 lower-case，覆盖三种冲突关系。
- 返回结构化冲突对象（含 ownerPromptTitle）。

### Pattern 3: Field-level onBlur commit
- trigger/aliases 分字段提交。
- 成功给字段级 saved 状态；失败就地展示冲突/校验错误并保留输入。

## Common Pitfalls

1. **只在 UI 做冲突判断**：content/options/command 行为不一致，回归困难。  
2. **仅主词查冲突，不查 alias 交叉**：会留下不可预测命中。  
3. **冲突提示只有“有冲突”**：用户无法修复，TRIG-03 不达标。  
4. **trigger 与 alias 一次性整表单提交**：违背锁定决策“字段级提交”。

## Validation Architecture

### Fast Loop
- Unit quick command: `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/trigger-rules.test.ts src/tests/prompt-assets/trigger-conflicts.test.ts src/tests/prompt-assets/commands.test.ts`
- Typecheck quick command: `bun run --filter @mr-cue/extension typecheck`

### End-to-End Gate
- E2E command: `bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts`

### Nyquist Strategy
- 每个任务提交后：至少运行 unit quick command。
- 每个 plan 完成后：运行 typecheck + 对应 E2E 子集。
- 阻断条件：任何冲突阻断回归失败或 onBlur 持久化断言失败。

## Sources

### Primary
- `apps/extension/src/features/prompt-assets/commands.ts`
- `apps/extension/src/entrypoints/options/App.svelte`
- `apps/extension/src/features/prompt-assets/storage.ts`
- `apps/extension/src/features/prompt-assets/selectors.ts`
- `apps/extension/e2e/prompt-assets.spec.ts`
- `docs/local-AIDP/core/06-业务规则与关键对象.md`

### Secondary
- WXT docs: https://wxt.dev/storage
- Chrome storage docs: https://developer.chrome.com/docs/extensions/reference/api/storage

## Metadata

**Research date:** 2026-03-18  
**Valid until:** 2026-04-17
