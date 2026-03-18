# Phase 03: Ownership & Versioning - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

本阶段仅交付 Ownership & Versioning 闭环：当用户首次编辑官方 Prompt 或首次修改官方 trigger 时，系统自动生成 `My Copy`；后续官方更新不会覆盖用户 `My Copy`；并支持按 Prompt 设置默认启动版本（`Official` / `My Copy`）。

不扩展到 Trigger 冲突治理、备份恢复、多语言增强等其他能力。

</domain>

<decisions>
## Implementation Decisions

### 决策原则（锁定）
- 当前开发模式以 agent loop 为主：默认由 agent 基于工程最佳实践与现有代码约束自主决策。
- 仅当事项属于 P0/P1 灰区、agent 无法稳定决策且影响重大时，才升级为用户决策讨论。
- 本阶段 context 目标是为后续 agent 提供“范围收敛与方向约束”，而非穷举实现细节。

### 首次分叉策略（P0）
- 首次编辑 Official 内容时：自动创建 `My Copy`，不使用阻塞确认弹窗。
- 首次修改 Official trigger 时：采用与内容编辑一致的策略（自动创建 `My Copy`）。
- 创建完成后自动切换到 `My Copy` 继续编辑，避免“修改未生效”的认知偏差。
- 使用轻量提示（toast/内联短提示）告知“已创建 My Copy，Official 不受影响”。

### 默认启动版本规则（P0）
- 每个 Prompt 具备独立默认启动版本设置（`Official` / `My Copy`）。
- 若该 Prompt 已存在 `My Copy`，默认推荐使用最近一次用户显式选择值；未显式设置时回退到 `Official`。
- 启动注入时严格读取该 Prompt 的默认版本，不做隐式跨 Prompt 继承。
- 当目标版本不存在（如 `My Copy` 被删除）时，回退到 `Official` 并提示一次性状态修正。

### 官方更新后的提示策略（P1）
- Official 有更新且用户当前主要使用 `My Copy` 时，提供非阻塞提示，说明“官方版本已更新，你的 My Copy 保持不变”。
- 提示频率采用低打扰策略：同一 Prompt 同一官方版本仅提示一次（或用户主动查看时展示）。
- 不做强制合并或自动覆盖；仅提供“查看 Official 变化入口”的提示能力（具体 UI 形态由实现阶段决定）。

### Official / My Copy 可视区分（P1）
- 在列表与详情处保持稳定标识：明确显示 `Official` 与 `My Copy` 标签。
- 当两者并存时，优先突出当前生效/当前编辑中的版本，避免误改。
- 不增加复杂版本树或重型对比 UI；保持轻量、可快速识别。

### Claude's Discretion
- 具体提示组件形态（toast、inline badge、banner）与视觉细节。
- 默认版本设置入口的具体摆放位置与微交互。
- “查看 Official 变化入口”的实现方式（例如跳转、抽屉、局部预览）。
- 一次性提示去重的存储键设计与过期策略。

</decisions>

<specifics>
## Specific Ideas

- 核心偏好：减少对用户的频繁决策请求，优先 agent 自主决策。
- 仅保留 P0/P1 且高影响灰区为显式约束点，其他由后续 agent 在实现中落地。
- ownership 体验应“低摩擦、可预期、不可误覆盖”：自动分叉 + 明确标识 + 不阻塞流程。

</specifics>

<deferred>
## Deferred Ideas

- Official 与 My Copy 的高级差异对比（逐行 diff / 合并策略）——后续独立 phase。
- 版本历史树、回滚点管理——超出 v1 `Official`/`My Copy` 简化模型。
- 跨设备同步后的 ownership 冲突策略——属于云同步能力范围。

</deferred>

---

*Phase: 03-ownership-versioning*
*Context gathered: 2026-03-17*
