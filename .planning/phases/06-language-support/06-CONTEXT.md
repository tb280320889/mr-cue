# Phase 06: Language Support - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

本阶段仅交付官方 Prompt 的双语支持（`zh-CN`、`en`）：用户可使用两种语言版本，且两种语言变体绑定同一 Prompt identity。
不扩展到新增语种、自动翻译服务、云同步或团队协作能力。

</domain>

<decisions>
## Implementation Decisions

### 官方双语目录组织
- 同一 Prompt identity 在列表中只占一条记录（不是拆成两条语言记录）。
- 在卡片头部提供语言小切换控件（`zh-CN` / `en`）。
- 卡片语言切换与右侧预览强联动：切换后预览立即同步到同语言版本。
- 明确显示“当前注入将使用的语言”标记，避免误注入。

### 语言切换与默认行为
- 首次默认语言跟随浏览器：浏览器语言为中文时默认 `zh-CN`，否则默认 `en`。
- 用户手动切换后，语言偏好全局记住（extension 级），在 options 与 launcher 保持一致。
- 支持按单条 Prompt identity 的临时语言覆盖，不改变全局默认偏好。
- 临时覆盖仅影响当前 identity 的本次选择，其余 identity 继续按全局偏好。

### 同 identity 的触发词策略
- 同一 identity 的双语版本共享一个主 trigger（不按语言拆主 trigger）。
- 语言指定主要通过 UI 切换完成，不新增语言后缀 trigger 作为主路径。
- 同 identity 的 alias 池也共享，继续沿用现有全局冲突检测规则。
- personal `My Copy` 允许按用户习惯调整 trigger（含语言语义），前提是通过既有 trigger/alias 校验与冲突阻断。

### 缺失翻译与回退体验
- 若当前偏好语言缺失，统一自动回退到英文（`en`）兜底。
- 回退时使用轻提示徽标（非阻断）标识“当前为英文兜底”。
- 发生回退后允许直接注入，不增加二次确认弹窗。
- 即使某条记录触发英文兜底，用户全局语言偏好仍被记住；回退仅作用于缺失该语言的记录。

### Claude's Discretion
- 具体 i18n 接入方案与库选型（在“使用 Svelte i18n 框架”前提下，由研究阶段给出推荐实现）。
- 语言切换控件与“英文兜底”徽标的具体视觉样式与布局细节。
- 临时覆盖的生命周期边界（仅会话/页面级状态管理细节）。
- launcher 与 options 间语言偏好同步的存储键命名与读写封装形式。

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirement anchors
- `.planning/ROADMAP.md` — Phase 06 边界与 LANG-01/02/03 的成功标准。
- `.planning/REQUIREMENTS.md` — `LANG-01`、`LANG-02`、`LANG-03` 的验收约束。
- `.planning/PROJECT.md` — 首发语言策略与产品定位约束（轻量 launcher，不做平台化扩张）。

### Product rules and language constraints
- `docs/local-AIDP/core/06-业务规则与关键对象.md` — 多语言规则（首发 `zh-CN`/`en`、同一 id 对应多语言内容）与关键对象约束。
- `docs/local-AIDP/core/05-范围与边界.md` — v1 范围边界与双语质量提升定位。
- `docs/local-AIDP/core/10-验收标准.md` — Requirement/Phase 层验收口径与失败判定。

### Prior phase decisions to preserve
- `.planning/phases/03-ownership-versioning/03-CONTEXT.md` — identity 与 Official/My Copy 规则，确保语言变体不破坏版本归属。
- `.planning/phases/04-trigger-management/04-CONTEXT.md` — trigger/alias 全局冲突阻断规则。
- `.planning/phases/05-backup-recovery/05-CONTEXT.md` — 导入校验复用 trigger 规则与一致性原则。

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/shared/src/prompt-assets.ts`：已定义 `PROMPT_LANGUAGES = ['zh-CN', 'en']`、`PromptAsset.lang` 与 `resolvePromptIdentity`，可直接作为双语 identity 基础。
- `apps/extension/src/features/prompt-assets/official-catalog.ts`：现有官方目录生成入口，可扩展为同 identity 多语言变体数据源。
- `apps/extension/src/features/prompt-assets/selectors.ts`：已有官方分组与排序逻辑，可承接“同 identity 单记录 + 语言切换”视图派生。
- `apps/extension/src/features/prompt-assets/commands.ts`：已支持 `lang` 字段读写与 trigger 冲突校验复用。
- `apps/extension/src/features/prompt-assets/components/AssetPreviewPane.svelte`：已显示 `lang` 元信息，适合作为语言状态与兜底提示承载点。

### Established Patterns
- identity 解析统一通过 `resolvePromptIdentity`，适合绑定双语变体到同一 Prompt 身份。
- trigger/alias 校验与冲突检测集中在领域层（`trigger-rules` + `trigger-conflicts`），语言能力应复用而非新建规则分叉。
- options 页面以派生 records 驱动列表/预览/编辑联动，适合实现“列表切换即预览同步”。

### Integration Points
- `apps/extension/src/entrypoints/options/App.svelte`：官方列表、预览、编辑与默认版本设置的主集成点。
- `apps/extension/src/entrypoints/content.ts` + `apps/extension/src/ui/launcher/Launcher.svelte`：注入前选择与 launcher 展示链路，需对齐语言偏好与回退语义。
- `apps/extension/src/features/prompt-assets/storage.ts`（现有偏好存储）可扩展承载全局语言偏好与临时覆盖状态。

</code_context>

<specifics>
## Specific Ideas

- 语言策略明确：当前仅做 `zh-CN` 和 `en`。
- 用户期望采用 Svelte i18n 框架路线，不引入超出阶段边界的新能力。
- 默认语言规则明确：浏览器语言为中文则默认中文，否则默认英文。
- 缺失当前语言时统一英文兜底，并保持“可继续操作、不阻断”。

</specifics>

<deferred>
## Deferred Ideas

- 新增第三语言及以上语种扩展（独立后续 phase）。
- 自动翻译流水线与翻译质量治理平台化能力（后续专题）。
- 语言维度的高级 trigger 路由体系（如语言后缀 trigger 策略）作为未来可选增强。

</deferred>

---

*Phase: 06-language-support*
*Context gathered: 2026-03-18*
