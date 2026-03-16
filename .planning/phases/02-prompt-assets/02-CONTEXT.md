# Phase 02: Prompt Assets - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

资产页提供官方 Prompt 的浏览（按 Pack/Level）、完整预览、个人 Prompt 的新建/编辑/删除，以及基础搜索。
不扩展到版本管理、diff 对比或其他新能力。

</domain>

<decisions>
## Implementation Decisions

### Pack 与层级结构
- Pack 固定为 4 类：Understand / Design / Diagnose / Refine。
- 每个 Pack 继续按 Level 分层：Lite / Full / Pro。
- “8 个常见情形”不再保留为资产分类/标签。

### 资产列表结构与密度
- 采用分组列表视图：按 Pack 分段，并在每段内按 Level 分组展示。
- 列表项信息密度与布局由 Claude 按插件最佳实践确定（保持信息清晰且可快速扫描）。

### 预览与详情呈现
- 预览触发方式、展示内容范围、关闭方式及是否直接注入，由 Claude 按插件最佳实践确定。

### 个人资产 CRUD 交互
- 新建/编辑/删除的入口与交互方式、删除确认策略、表单呈现方式，由 Claude 按插件最佳实践确定。

### 搜索行为与范围（最小可用）
- 默认搜索范围：官方 + 个人。
- 匹配字段：标题 + 触发词 + 标签。
- 排序方式：相关性优先。
- 无结果提示：提供“无结果”提示 + 一键清空搜索。

### Claude's Discretion
- 列表项具体展示字段与视觉密度。
- 预览交互细节（入口、关闭方式、注入动作位置）。
- CRUD 交互细节（按钮位置、确认与撤销形式、表单容器）。

</decisions>

<specifics>
## Specific Ideas

- 资产结构基于 4 Pack（Understand/Design/Diagnose/Refine）与 3 Level（Lite/Full/Pro）。

</specifics>

<deferred>
## Deferred Ideas

- 官方版本迭代时提供 Git diff 类快速对比（hover/click popup）——归入 Phase 03: Ownership & Versioning。

</deferred>

---

*Phase: 02-prompt-assets*
*Context gathered: 2026-03-16*
