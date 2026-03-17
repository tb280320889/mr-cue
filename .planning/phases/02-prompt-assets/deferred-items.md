# Deferred Items

## 2026-03-16 — Out-of-scope discoveries during 02-02 execution

- `apps/extension/src/features/prompt-assets/commands.ts`（未跟踪）
- `apps/extension/src/features/prompt-assets/components/DeleteAssetDialog.svelte`（未跟踪，且存在 `role="alertdialog"` a11y warning）
- `apps/extension/src/features/prompt-assets/components/PersonalAssetForm.svelte`（未跟踪，存在多处 `state_referenced_locally` Svelte warning）
- `apps/extension/src/features/prompt-assets/search.ts`（未跟踪）
- `apps/extension/src/tests/prompt-assets/commands.test.ts`（未跟踪）
- `apps/extension/src/tests/prompt-assets/search.test.ts`（未跟踪）

说明：以上文件与警告不属于 02-02 计划范围（本计划仅覆盖官方 catalog、分组 selector、只读浏览与完整预览组件、对应单测），因此按执行规则记录为 deferred，不在本计划内修复。
