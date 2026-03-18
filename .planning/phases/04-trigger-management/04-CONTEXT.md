# Phase 04: Trigger Management - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

本阶段仅交付 Trigger Management：用户可为每个 Prompt 设置一个主触发词与少量 alias，触发词与 alias 可持久化保存；当出现冲突时，系统阻止保存并提供清晰的解决指引。

</domain>

<decisions>
## Implementation Decisions

### 触发词输入规则
- 主触发词采用单 token 规则：不允许空格短语。
- 触发匹配不区分大小写，统一按大小写折叠后比较，避免同词不同大小写造成混淆。
- 主触发词长度范围为 2-32 字符。
- 字符集采用保守可读策略：允许字母、数字、下划线及少量常见符号（如 `-`、`.`、`:`）。

### 别名策略边界
- 每个 Prompt 的 alias 上限为 3 个。
- alias 列表在保存前自动清理空字符串与纯空白项。
- 同一 Prompt 内 alias 去重采用大小写不敏感策略。
- alias 不可与本 Prompt 主触发词重复（大小写不敏感），重复则阻止保存并提示修正。

### 冲突判定与提示方式
- 冲突判定采用全局范围（跨语言、跨 Prompt）统一检查，避免同值触发词产生不可预测注入目标。
- 冲突检查覆盖主触发词与 alias 的交叉关系（主词-主词、主词-alias、alias-alias）。
- 冲突提示展示具体冲突项与所属 Prompt 名称，不使用仅“有冲突”的模糊提示。
- 解决引导提供 2-3 条明确操作建议（如修改主触发词、删除冲突 alias、调整为未占用值）。

### 编辑与保存体验
- 采用失焦即存（on blur save）体验，避免额外保存步骤。
- 保存成功采用轻量非阻塞反馈（短 toast + 字段状态已保存）。
- 保存失败时保留用户输入并就地标注错误，便于就近修正。
- 主触发词与 alias 分开提交：哪个字段被编辑就校验并提交哪个字段。

### Claude's Discretion
- 输入合法性错误文案的具体措辞与多语言文本细节。
- 冲突提示面板的具体视觉组织方式（行内、toast、侧栏）与图标样式。
- 失焦保存时的防抖/节流细节与成功反馈展示时长。

</decisions>

<specifics>
## Specific Ideas

- 用户多次明确授权：在不扩展范围前提下，由 Claude 依据项目目标与最佳工程实践锁定细节。
- 用户明确选择：alias 上限为 3 个。
- 用户明确选择：保存时机为失焦即存。

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 04-trigger-management*
*Context gathered: 2026-03-18*
