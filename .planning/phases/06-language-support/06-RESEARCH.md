---
phase: 06-language-support
status: complete
date: 2026-03-18
source: gsd-plan-phase
---

# Phase 06 Research — Language Support

## Research Goal

回答「为了把 Phase 06 规划好，需要提前确定哪些实现事实、边界和风险？」

## Inputs Reviewed

- `.planning/phases/06-language-support/06-CONTEXT.md`
- `.planning/ROADMAP.md`
- `.planning/REQUIREMENTS.md`
- `.planning/STATE.md`
- `packages/shared/src/prompt-assets.ts`
- `apps/extension/src/features/prompt-assets/official-catalog.ts`
- `apps/extension/src/features/prompt-assets/selectors.ts`
- `apps/extension/src/features/prompt-assets/commands.ts`
- `apps/extension/src/features/prompt-assets/storage.ts`
- `apps/extension/src/entrypoints/options/App.svelte`
- `apps/extension/src/entrypoints/content.ts`
- `apps/extension/src/ui/launcher/Launcher.svelte`

## Discovery Level Decision

**Level 2 — Standard Research（15-30 min）**

理由：

1. 改造跨越 shared schema、领域选择器、options UI、content/launcher 注入链路。
2. 需要在“同 identity 双语变体”与已有 Official/My Copy 机制之间保持一致语义。
3. context 明确“使用 Svelte i18n 框架”，需要先确定接入边界（UI 文案 vs Prompt 正文资产）。

## Locked Decisions（来自 06-CONTEXT.md）

1. 同一 Prompt identity 在列表只出现一条记录，不拆成两条语言记录。
2. 卡片语言切换（`zh-CN` / `en`）与预览强联动。
3. 明确显示“当前注入将使用的语言”。
4. 默认语言：浏览器中文 -> `zh-CN`，否则 `en`。
5. 用户手动切换后，全局语言偏好需跨 options 与 launcher 保持一致。
6. 支持按 identity 的临时语言覆盖，且不改写全局默认。
7. 同 identity 的主 trigger 与 alias 池共享，不按语言拆分触发词主路径。
8. 当前偏好语言缺失时统一回退 `en`，并显示非阻断“英文兜底”提示。

## Deferred Ideas（本阶段禁止落地）

- 第三语言及以上扩展。
- 自动翻译流水线。
- 语言后缀 trigger 路由体系。

## Current Code Reality

1. `PROMPT_LANGUAGES = ['zh-CN', 'en']` 已存在（`packages/shared/src/prompt-assets.ts`）。
2. 官方 catalog 目前只有 `zh-CN` 版本（`official-catalog.ts` 固定 `lang: 'zh-CN'`）。
3. `selectors.ts` 仅按 pack/level 分组官方记录，不包含 identity+language 视图抽象。
4. `App.svelte` 已有默认版本（Official/My Copy）能力，但没有语言偏好/覆盖状态。
5. `content.ts` 注入以 identity+version 解析，不区分官方多语言候选。

## Recommended Technical Direction

### 1) 数据建模（不改动 identity 根规则）

- 官方目录扩展为双语条目：每个 pack/level 产出 `zh-CN` 与 `en` 两条资产。
- 两条资产通过同一 `originOfficialId` 绑定为同一 identity。
- 继续复用 `resolvePromptIdentity`，避免新增第二套 identity 解析。

### 2) 语言解析策略（独立于版本解析）

- 新增语言解析函数（建议 `language-resolution.ts`）：
  - 输入：identity、全局偏好、临时覆盖、官方候选列表。
  - 输出：resolvedLang、resolvedAsset、fallbackUsed（布尔）。
- 规则：`override(identity) > globalPreference > browserDefault`，缺失时回退 `en`。

### 3) 偏好存储边界

- 新增 `promptLanguagePreference`（extension 级全局持久化）。
- 临时覆盖保留在运行态（Options 页面局部状态/Launcher store），不持久化为全局。
- 注入链路只消费“当前会话生效语言”结果，不直接改写全局。

### 4) Svelte i18n 接入边界

- 使用 `svelte-i18n` 仅处理 UI 文案（按钮、标签、提示文案）。
- Prompt 正文与标题仍由官方 catalog 资产提供，不通过 i18n 词典生成。
- 这样可避免文案国际化与 Prompt 资产版本管理耦合。

### 5) UI 呈现关键点

- 列表中一条 identity 记录内提供 `zh-CN / en` 切换控件。
- 预览区显示“当前注入语言”以及“英文兜底”徽标（仅 fallbackUsed=true 时）。
- 保持非阻断，不引入确认弹窗。

## Common Pitfalls to Avoid

1. **把双语拆成两条列表记录** → 违反锁定决策。  
2. **将临时覆盖持久化成全局设置** → 违反“仅当前 identity 临时生效”。  
3. **在注入链路直接写回偏好** → 容易污染全局状态。  
4. **触发词按语言分叉** → 破坏既有 TRIG 规则及冲突模型。  
5. **将 Prompt 正文放进 i18n 字典** → 资产治理边界失控。

## Validation Architecture

### Test Surface

- Unit（Vitest）
  - `src/tests/prompt-assets/selectors.test.ts`：identity 合并与语言选择派生。
  - `src/tests/prompt-assets/versioning.test.ts`：版本+语言联动解析边界。
  - `src/tests/prompt-assets/commands.test.ts`：trigger 规则不受语言切换影响。
- E2E（Playwright）
  - `e2e/prompt-assets.spec.ts`：options 语言切换、预览联动、fallback 徽标。
  - `e2e/launcher-smoke.spec.ts`：launcher 注入语言与全局偏好一致。

### Fast/Full Commands

- 快速：`bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/selectors.test.ts src/tests/prompt-assets/versioning.test.ts`
- 全量：`bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts launcher-smoke.spec.ts`

## Planning Implications

建议拆为 3 个顺序计划（Wave 1 → Wave 2 → Wave 3）：

1. **基础契约与语言解析层**：catalog 双语化 + selector/解析函数 + 偏好存储。  
2. **Options 工作区交互层**：语言切换控件、预览联动、fallback 提示。  
3. **Launcher 注入闭环与回归**：content/launcher 消费语言解析并补齐 E2E。

这能把高风险“数据/解析层”与“UI/注入层”解耦，降低返工概率。
