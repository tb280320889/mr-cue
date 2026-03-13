# Phase 1: Launch & Injection - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## Phase Boundary

在 ChatGPT、Gemini、Claude 页面上，用户可通过已配置触发词或快捷键打开启动器，并可一键将所选 Prompt 注入当前激活输入区；若注入失败，需提供清晰反馈并支持重试且不丢失已选 Prompt。

</domain>

<decisions>
## Implementation Decisions

### 失败反馈与重试流程
- 失败提示采用 `Toast + 启动器内联错误` 双通道反馈。
- 失败后先自动重试 1 次；若仍失败，提供手动“立即重试”入口。
- 重试过程中保留上下文状态：`已选 Prompt + 搜索词 + 列表滚动位置`。
- 错误信息采用分类型展示（如未聚焦输入框、页面不支持、注入异常），并附对应建议动作。

### 启动器打开行为
- 同时支持触发词与快捷键打开；快捷键优先级高于触发词。
- 触发词仅在输入框已聚焦且命中完整 token 时触发（避免普通文本误触）。
- 启动器打开与关闭不清空用户当前输入内容；`Esc` 可快速关闭并返回输入。
- 若页面可支持但当前未聚焦可编辑输入区，提示用户先聚焦输入框再操作。

### 注入目标与注入后交互
- 注入目标固定为当前激活输入元素；若存在选中文本则替换，否则在光标处插入。
- 注入时保留 Prompt 原始换行与文本格式，不做自动改写。
- 注入成功后默认关闭启动器并给出轻量成功反馈，同时保持输入框焦点。
- 不自动发送消息，发送动作始终由用户手动触发。

### Claude's Discretion
- 触发词 token 边界判定的精确规则（空格/换行/标点具体组合）。
- 成功/失败提示的文案与展示时长。
- 各站点细微 DOM 差异下的输入框定位后备策略（不改变上述用户可见行为）。

</decisions>

<specifics>
## Specific Ideas

- 用户明确采用默认决策策略：在上下文足够、且不影响 P0 关键进展时，非关键用户决策由 agent 直接给出默认方案并推进。

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-launch-injection*
*Context gathered: 2026-03-13*
