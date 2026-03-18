# Phase 05: Backup & Recovery — Research

**Date:** 2026-03-18  
**Scope:** BKUP-01, BKUP-02, BKUP-03  
**Discovery Level:** Level 0（复用现有代码模式，无新增外部依赖）

## Research Question

如何在现有 WXT + Svelte + local storage 架构中，以最小新增复杂度实现：

1. 可审阅、可迁移的本地 JSON 导出（含 schemaVersion）
2. 导入前阻断式校验（结构、规则、冲突）
3. 校验通过后的原子恢复（无 partial write）

## Current Codebase Findings

### Existing building blocks (directly reusable)

- `apps/extension/src/features/prompt-assets/storage.ts`
  - 已有 `personalPromptAssets`、`promptLaunchVersionPrefs` 两类 versioned storage item
- `apps/extension/src/features/prompt-assets/trigger-rules.ts`
  - 已有 trigger/alias 规范化和合法性校验（2-32、字符集、alias<=3）
- `apps/extension/src/features/prompt-assets/trigger-conflicts.ts`
  - 已有全局冲突索引与 `TRIGGER_CONFLICT` 语义模型
- `apps/extension/src/features/prompt-assets/versioning.ts`
  - 已有 `my-copy` 缺失回退 `official` 的 correction 信号模式
- `apps/extension/src/entrypoints/options/App.svelte`
  - 已有结构化错误面板与状态提示交互模式

### Architecture constraints

- 本项目坚持 local-first，不接入云端同步（`PROJECT.md` + `CONTEXT.md`）
- 所有 Prompt 身份锚定 `originOfficialId`（Phase 03 决策）
- trigger 冲突语义必须与现有编辑流一致（Phase 04 决策）

## Standard Stack for This Phase

- **Data format:** UTF-8 JSON 单文件
- **Storage target:** `personalPromptAssets` + `promptLaunchVersionPrefs`（仅此两项）
- **Validation style:** dry-run 先校验，失败即阻断；成功才提交
- **Testing:** Vitest unit + Playwright e2e（沿用现有脚本）

## Recommended Implementation Shape

### 1) New domain module: backup.ts

建议在 `apps/extension/src/features/prompt-assets/backup.ts` 新增纯领域模块，导出：

- `exportBackupPayload(...)`
- `validateBackupPayload(...)`
- `applyBackupSnapshot(...)`

核心约束：

- `schemaVersion` 固定整数（v1=1）
- payload 顶层固定：`schemaVersion` / `exportedAt` / `appVersion` / `data`
- `data` 固定：`personalPromptAssets` / `promptLaunchVersionPrefs`

### 2) Atomic import commit

导入流程拆为两阶段：

1. validate（不写库）
2. commit（单次写入 personal + prefs）

若 commit 抛错：保持原数据不变（通过先持有 snapshot，再统一写入完成后才更新 UI 状态）。

### 3) Import validation matrix

阻断级校验：

- JSON parse 失败
- `schemaVersion` 不支持
- 顶层字段缺失/类型错误
- `data.personalPromptAssets` 非数组或元素结构错误
- trigger/alias 规则错误（复用 `validateTriggerInput`）
- 全局冲突（复用 `buildTriggerIndex` + `detectTriggerConflicts`）

通过后修正：

- `promptLaunchVersionPrefs` 指向缺失 My Copy 的项，回退为 `official`
- 将修正清单纳入成功摘要

## Don’t Hand-Roll (must reuse)

- 不自写第二套 trigger 规则（复用 `trigger-rules.ts`）
- 不自写第二套冲突模型（复用 `trigger-conflicts.ts`）
- 不在 UI 中拼接导入核心逻辑（UI 仅触发 + 展示）

## Common Pitfalls

1. **导入逻辑写在 App.svelte** → 难测、易漂移  
2. **校验通过前先写一部分 storage** → 破坏原子性  
3. **偏好修正静默发生** → 用户感知不一致  
4. **冲突校验只看 personal** → 与现有全局规则不一致

## Validation Architecture

### Requirement-to-check mapping

- **BKUP-01:** 导出文件包含 schemaVersion 与固定顶层结构；导出边界仅 personal + prefs
- **BKUP-02:** 有效文件可恢复 personal + prefs，导入后 options 视图即时刷新
- **BKUP-03:** 无效/不兼容文件在写入前被阻断，展示结构化问题清单与建议

### Test strategy

- Unit（重点）：
  - `backup.test.ts` 覆盖导出结构、排序稳定性、校验失败矩阵、偏好修正
- Integration/unit：
  - `commands` 或 backup 应用层测试覆盖 atomic commit/no partial write
- E2E：
  - options 导入无效文件失败提示
  - options 导入有效文件后列表与默认版本状态更新

### Nyquist readiness

- 每个任务都提供 `<automated>` 命令
- 不使用 watch 模式
- 关键用户真值（导出、导入成功、导入阻断）均有自动化采样点
