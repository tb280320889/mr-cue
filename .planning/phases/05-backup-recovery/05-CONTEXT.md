# Phase 05: Backup & Recovery - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

本阶段仅交付本地备份与恢复闭环：用户可导出个人 Prompt 资产到本地文件（包含 schema version），并可导入有效备份恢复个人资产；对不兼容或损坏文件在导入前阻止并给出清晰错误。

不扩展到云同步、团队共享、复杂冲突优先级系统或高级版本树能力。

</domain>

<decisions>
## Implementation Decisions

### 导出文件形态（P0）
- 导出格式固定为单文件 JSON，编码 UTF-8，不采用压缩包或多文件结构。
- 文件命名采用 `mr-cue-backup-{yyyyMMdd-HHmmss}.json`，便于用户离线识别时间点。
- 导出 payload 顶层固定包含：`schemaVersion`、`exportedAt`、`appVersion`、`data`。
- `schemaVersion` 从 v1 起始为整数版本号（首版 `1`），后续迁移以该字段为唯一入口，不做隐式猜测。

### 导出内容边界（P0）
- 仅导出用户可写且与恢复直接相关的数据：`personalPromptAssets` 与 `promptLaunchVersionPrefs`。
- 不导出官方目录（`OFFICIAL_PROMPT_CATALOG`）与运行期提示状态（如 ownership notice 去重状态）。
- 导出时按稳定顺序序列化（identity/pack/level/title/id），减少无意义 diff，便于人工审阅。

### 导入合并策略（P0）
- 导入采用“校验通过后一次性覆盖 personal 区”的恢复语义，而非逐条 merge。
- 覆盖范围与导出边界一致：`personalPromptAssets`、`promptLaunchVersionPrefs` 同步替换。
- `promptLaunchVersionPrefs` 中指向不存在 `My Copy` 的项在导入后立即修正为 `official`（沿用既有 fallback 规则）。
- 导入不触碰官方资产与其更新链路，继续满足 `My Copy` 不被官方自动覆盖的硬约束。

### 校验与报错体验（P0）
- 导入前执行 dry-run 校验，任一阻断级错误即拒绝写入。
- 阻断级校验至少覆盖：JSON 解析失败、schemaVersion 不支持、必填字段缺失、字段类型不合法、trigger/alias 规则不合法、全局冲突（含主触发词与 alias 交叉冲突）。
- 错误展示采用“问题清单 + 修复建议”结构，不使用仅“导入失败”的笼统提示。
- 触发词冲突复用现有 `TRIGGER_CONFLICT` 语义与 guidance 风格，保持编辑保存与导入恢复的一致体验。

### 原子恢复与回滚（P1）
- 导入写入必须原子化：先完成全部校验，再执行单次提交；禁止“部分成功”。
- 若写入阶段出现异常，保持当前本地数据不变（no partial write）。
- 导入流程采用“验证结果对象 + 最终提交函数”双阶段结构，避免 UI 直接拼接写入逻辑。

### 恢复完成后反馈（P1）
- 成功反馈除“导入成功”外，必须包含可观察摘要：恢复资产数、恢复偏好项数、修正回退项数。
- 成功后在 options 页立即刷新视图并保持可继续编辑，不要求用户手动重载页面。
- 若存在非阻断修正（如偏好回退到 official），在成功反馈中明确列出，避免“静默改动”。

### Claude's Discretion
- 导出 JSON 的键顺序实现细节与序列化工具选择。
- 导入错误列表的视觉布局（表格/列表/分组）与文案微调。
- 成功摘要在 toast 与内联区域的组合方式。
- 导入按钮交互细节（选择文件触发、禁用态展示、处理中状态文案）。

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and acceptance
- `.planning/ROADMAP.md` — Phase 05 边界、成功标准、降级与回滚原则（含“导入失败需原子取消”）。
- `.planning/REQUIREMENTS.md` — BKUP-01/BKUP-02/BKUP-03 的验收约束。
- `.planning/PROJECT.md` — 轻量产品定位与本地优先约束（不走云同步）。

### Product rules and process constraints
- `docs/local-AIDP/core/05-范围与边界.md` — v1 范围约束与备份恢复处于核心闭环。
- `docs/local-AIDP/core/06-业务规则与关键对象.md` — Official/My Copy 与 trigger 冲突规则硬约束。
- `docs/local-AIDP/core/07-关键流程与状态流.md` — 备份恢复目标流程（导出→迁移/重装→导入校验）。
- `docs/local-AIDP/core/09-非功能要求.md` — 资产保护与导入导出可恢复性要求。
- `docs/local-AIDP/core/10-验收标准.md` — 备份导入导出可用性验收口径。

### Prior phase decisions that must be preserved
- `.planning/phases/03-ownership-versioning/03-CONTEXT.md` — identity 锚定与版本回退规则，导入恢复不得破坏。
- `.planning/phases/04-trigger-management/04-CONTEXT.md` — trigger/alias 校验与冲突阻断规则，导入路径必须复用。

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/extension/src/features/prompt-assets/storage.ts`：已有 `personalPromptAssets` 与 `promptLaunchVersionPrefs` 两类本地存储项，可直接作为导出/导入目标。
- `apps/extension/src/features/prompt-assets/trigger-rules.ts`：可复用 trigger/alias 规范化与合法性校验。
- `apps/extension/src/features/prompt-assets/trigger-conflicts.ts`：可复用全局冲突检测与 guidance 生成，确保导入与编辑体验一致。
- `apps/extension/src/features/prompt-assets/versioning.ts`：已有 `my-copy -> official` 缺失回退与修正信号逻辑，可承接导入后偏好修正。

### Established Patterns
- `apps/extension/src/features/prompt-assets/commands.ts`：领域命令层统一处理校验与写入，错误通过结构化异常返回给 UI。
- `apps/extension/src/entrypoints/options/App.svelte`：现有错误面板与状态反馈机制已支持冲突详情与指导信息展示。
- `packages/shared/src/prompt-assets.ts`：共享类型是数据结构单一真源，导入 schema 需与其保持一致演进。

### Integration Points
- options 工作区是备份入口主承载面：`apps/extension/src/entrypoints/options/App.svelte`。
- 导入导出领域逻辑建议新增在 `apps/extension/src/features/prompt-assets/` 下（与 commands/selectors/versioning 同层）。
- 导入后应更新 `personalAssets` 与 `launchVersionPrefs` 绑定状态，触发现有派生视图（分组、预览、搜索）自动刷新。

</code_context>

<specifics>
## Specific Ideas

- 用户明确授权：本阶段 P0/P1 灰区由 Claude 依据业务目标与工程最佳实践直接锁定，无需逐项二次确认。
- 讨论重点保持在“可恢复、可校验、可解释”的备份体验，而非扩展新能力。

</specifics>

<deferred>
## Deferred Ideas

- 云端同步与跨设备自动恢复（独立后续 phase，不在本地备份恢复闭环内）。
- 备份文件加密/口令保护与密钥管理（安全增强主题，后续独立评估）。
- 选择性导入（按 Pack/语言/单条 Prompt 粒度）与交互式冲突解决器（属于高级恢复能力）。

</deferred>

---

*Phase: 05-backup-recovery*
*Context gathered: 2026-03-18*
