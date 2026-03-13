# Phase 1: Launch & Injection - Research

**Researched:** 2026-03-13
**Domain:** WXT + Svelte (MV3) 多站点启动与注入链路
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### 失败反馈与重试流程
- 失败提示采用 `Toast + 启动器内联错误` 双通道反馈。
- 失败后先自动重试 1 次；若仍失败，提供手动“立即重试”入口。
- 重试过程中保留上下文状态：`已选 Prompt + 搜索词 + 列表滚动位置`。
- 错误信息采用分类型展示（如未聚焦输入框、页面不支持、注入异常），并附对应建议动作。

#### 启动器打开行为
- 同时支持触发词与快捷键打开；快捷键优先级高于触发词。
- 触发词仅在输入框已聚焦且命中完整 token 时触发（避免普通文本误触）。
- 启动器打开与关闭不清空用户当前输入内容；`Esc` 可快速关闭并返回输入。
- 若页面可支持但当前未聚焦可编辑输入区，提示用户先聚焦输入框再操作。

#### 注入目标与注入后交互
- 注入目标固定为当前激活输入元素；若存在选中文本则替换，否则在光标处插入。
- 注入时保留 Prompt 原始换行与文本格式，不做自动改写。
- 注入成功后默认关闭启动器并给出轻量成功反馈，同时保持输入框焦点。
- 不自动发送消息，发送动作始终由用户手动触发。

### Claude's Discretion
- 触发词 token 边界判定的精确规则（空格/换行/标点具体组合）。
- 成功/失败提示的文案与展示时长。
- 各站点细微 DOM 差异下的输入框定位后备策略（不改变上述用户可见行为）。

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| LAUN-01 | User can open launcher via configured trigger or shortcut from ChatGPT, Gemini, and Claude pages | 使用 `content script` 统一挂载启动器入口，`commands + 站点输入监听`双路径触发，并按站点适配器隔离匹配逻辑。 |
| LAUN-02 | User can inject a selected prompt into the active input area with one action | 构建 `active-input resolver + 插入策略`（选中替换/光标插入），统一处理 textarea/contenteditable 两类输入模型。 |
| LAUN-03 | User can get clear feedback when injection fails and retry without losing selected prompt | 采用 `typed error + 单次自动重试 + 手动重试`，并将 UI 状态存于内容脚本内存状态机（不清空选中项/搜索词/滚动位置）。 |
</phase_requirements>

## Summary

Phase 1 在当前仓库属于 `M2 技术骨架跑通`与 `P1 Launch & Injection` 交集：代码基线已具备 WXT/Svelte 最小模板（`content.ts`, `background.ts`, popup），但尚无站点注入与状态管理实现。规划应优先建立“站点适配 + 启动/注入核心 + 失败重试反馈”三段式闭环，避免先做重 UI 或资产管理能力。

根据项目文档（`docs/gsd-01`, `docs/gsd-03`, `docs/gsd-04`, `docs/gsd-06`），首要目标是最小摩擦和稳定性，不做复杂平台扩展。研究结论建议将 P1 拆为 3 个可执行 plans：基础站点适配与触发检测、注入与错误重试引擎、轻量 launcher UI 与状态保持联调。这样能保证每个 plan 2-3 任务、上下文预算可控，并且每个 requirement 都有明确落点。

**Primary recommendation:** 采用“适配器优先”的内容脚本架构：先统一输入框识别与触发事件，再接入注入引擎和失败重试状态机，最后挂接最小 launcher 交互层。

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `wxt` | `^0.20.18` | 扩展构建、entrypoint、MV3 配置 | 仓库已选定，天然支持 content/background/popup 分离。 |
| `svelte` | `^5.53.7` | 启动器 UI 组件 | 仓库现有 UI 方案，保持一致降低实现摩擦。 |
| `vitest` | `^4.1.0` | 关键逻辑测试 | 现有测试基线已启用，适合输入识别与注入策略单测。 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@wxt-dev/module-svelte` | `^2.0.4` | Svelte 与 WXT 集成 | 内容脚本内嵌 UI（launcher）挂载时使用。 |
| `typescript` | `^5.9.3` | 类型约束 | 适配器接口、错误类型、状态机事件定义。 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Svelte launcher | Shadow DOM + 原生 DOM 拼装 | 可减依赖，但会牺牲现有代码一致性与可维护性。 |
| 纯正则触发检测 | 语法树/复杂 tokenizer | 精度更高但超出 P1 最小范围，不利于快速闭环。 |

**Installation:**
```bash
bun run --filter @mr-cue/extension test
```

## Architecture Patterns

### Recommended Project Structure
```text
apps/extension/src/
├── entrypoints/
│   ├── content.ts
│   ├── background.ts
│   └── popup/
├── core/
│   ├── adapters/          # chatgpt/gemini/claude 输入识别
│   ├── launch/            # trigger + shortcut 判定
│   └── inject/            # 注入与重试
├── ui/
│   └── launcher/          # 轻量 launcher 组件
└── tests/
    ├── launch-*.test.ts
    └── inject-*.test.ts
```

### Pattern 1: Site Adapter Registry
**What:** 每站点实现统一接口（定位输入框、聚焦判断、可用性检查），由 registry 按 URL 分发。
**When to use:** ChatGPT/Gemini/Claude DOM 差异处理。
**Example:** `resolveAdapter(location.href) -> adapter.findActiveInput(document)`。

### Pattern 2: Injection State Machine
**What:** `idle -> injecting -> retrying -> failed/success` 状态流，错误分类驱动反馈和动作。
**When to use:** LAUN-03 失败反馈与重试，保证状态不丢失。
**Example:** `injectOnce(); onError(type) => maybeRetry(1) => exposeManualRetry()`。

### Pattern 3: Non-destructive UI Overlay
**What:** launcher 作为覆盖层，不修改宿主输入内容，仅读取焦点并执行注入。
**When to use:** LAUN-01 与 LAUN-02 联动，避免破坏站点原生输入体验。

### Anti-Patterns to Avoid
- **全站点硬编码选择器混写在一个文件：** 站点改版后影响面过大，应分 adapter 文件。
- **触发即注入：** 会误操作，必须先显式选择 prompt 再注入。
- **失败后清空 UI 状态：** 直接违背 LAUN-03 与上下文锁定决策。

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| 多入口生命周期管理 | 自定义构建脚本/注入器 | WXT entrypoints + defineContentScript | 减少 MV3 生命周期坑与构建复杂度。 |
| 复杂全局状态同步 | background 持久长驻内存 | 内容脚本局部状态 + 必要消息通道 | MV3 service worker 不保证常驻，内存态不可靠。 |
| 大而全错误码系统 | 过度抽象错误框架 | 小型 typed error enum | P1 场景有限，保持可读与可测即可。 |

**Key insight:** P1 关键不是“功能数量”，而是“跨站点最小稳定链路”；应优先可验证的窄闭环实现。

## Common Pitfalls

### Pitfall 1: 输入框识别与焦点状态混淆
**What goes wrong:** 找到可编辑元素但并非当前激活输入区，导致注入位置错误。
**Why it happens:** 仅按选择器匹配，未校验 `document.activeElement` 与可见性。
**How to avoid:** 适配器返回 `activeInput` 必须同时满足“可编辑 + 可见 + 已激活/可聚焦”。
**Warning signs:** 注入成功日志存在，但用户看不到文本变化。

### Pitfall 2: contenteditable 注入丢失换行
**What goes wrong:** 文本插入后换行被折叠或光标位置异常。
**Why it happens:** 将 textarea 逻辑直接用于富文本容器。
**How to avoid:** 将 textarea 与 contenteditable 分支处理，统一前后光标恢复策略。
**Warning signs:** 多行 Prompt 注入后显示为单段或光标跳到开头。

### Pitfall 3: 重试流程破坏 UI 状态
**What goes wrong:** 自动重试后 UI 被重置，用户失去已选 Prompt 与检索上下文。
**Why it happens:** 错误分支直接走初始化路径。
**How to avoid:** 将 `selection/search/scroll` 放在独立持久状态对象，仅在用户显式关闭后清理。
**Warning signs:** 失败一次后列表回到顶部、搜索词消失。

## Code Examples

Verified patterns from project baseline:

### Content script entrypoint pattern
```typescript
export default defineContentScript({
  matches: ['*://*.google.com/*'],
  main() {
    console.log('Hello content.')
  },
})
```

### Background entrypoint pattern
```typescript
export default defineBackground(() => {
  console.log('Hello background!', { id: browser.runtime.id })
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| 单站点固定选择器 | 适配器分层（按站点拆分） | MV3 多站点扩展普及后 | 降低 DOM 变更冲击面与维护成本。 |
| 一次失败即终止 | typed error + 自动重试一次 | 近年扩展 UX 质量基线提升 | 提升成功率且不增加用户负担。 |

## Open Questions

1. **三站点输入容器最小稳定选择器集**
   - What we know: 当前仅模板代码，尚无真实选择器实现。
   - What's unclear: 各站点在登录态/新 UI 版本下差异。
   - Recommendation: 在 Plan 01 增加适配器单测样本与回退选择器策略。

2. **触发词 token 边界细则**
   - What we know: 已锁定“完整 token 命中才触发”。
   - What's unclear: 标点、全角空格、换行边界细节。
   - Recommendation: Plan 01 以规则函数+表驱动单测先落地，再按站点行为微调。

## Sources

### Primary (HIGH confidence)
- `apps/extension/package.json` — 确认 WXT/Svelte/Vitest 版本与脚本。
- `apps/extension/wxt.config.ts` — 确认 WXT + Svelte 模块接入。
- `docs/gsd-06-technical-architecture.md` — 技术路线与 M2-M4 约束。
- `docs/gsd-01-product-charter.md` — P0 目标与非目标约束。
- `docs/gsd-03-prompt-asset-rules.md` — 轻量与最小复杂度边界。
- `.planning/ROADMAP.md` + `.planning/REQUIREMENTS.md` + `01-CONTEXT.md` — P1 合同与用户锁定决策。

### Secondary (MEDIUM confidence)
- `.agents/skills/wxt-browser-extensions/SKILL.md` — WXT 领域最佳实践清单（用于规划约束）。

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - 完全基于仓库现有依赖与配置。
- Architecture: HIGH - 由项目文档与现有结构直接推导。
- Pitfalls: MEDIUM - 基于扩展通用经验 + 当前代码基线推断。

**Research date:** 2026-03-13
**Valid until:** 2026-04-12
