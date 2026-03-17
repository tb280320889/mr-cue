# Phase 03: Ownership & Versioning - Research

**Researched:** 2026-03-17  
**Domain:** WXT + Svelte 扩展内 Prompt 资产所有权分叉与版本默认选择  
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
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

### Deferred Ideas (OUT OF SCOPE)
- Official 与 My Copy 的高级差异对比（逐行 diff / 合并策略）——后续独立 phase。
- 版本历史树、回滚点管理——超出 v1 `Official`/`My Copy` 简化模型。
- 跨设备同步后的 ownership 冲突策略——属于云同步能力范围。
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| OWNR-01 | User gets an automatic `My Copy` the first time they edit an official prompt | 设计“按官方资产 id 归属”的 fork-on-write 命令；首次编辑触发创建 personal 副本并切换编辑上下文 |
| OWNR-02 | User gets an automatic `My Copy` the first time they modify an official prompt trigger | trigger 修改与 body 修改共用同一 fork 入口（统一判定 first-write），避免双路径行为不一致 |
| OWNR-03 | User `My Copy` is never overwritten by official updates | 建立“official catalog 只读 + personal storage 独立”硬边界；注入读取按默认版本选择 resolved record |
| OWNR-04 | User can set default launch version (`Official` or `My Copy`) per prompt | 新增 per-prompt 启动偏好存储（versioned item），并在 content launcher 注入前按 prompt identity 解析 |
</phase_requirements>

## Summary

当前代码库已具备本阶段的关键地基：`official` 与 `personal` 在数据读写上天然分离（`OFFICIAL_PROMPT_CATALOG` 静态只读 + `personalPromptAssets` 本地存储），并且使用 WXT `storage.defineItem(..., { version })`，这使得 Ownership & Versioning 最小闭环可以在现有架构内增量完成，无需重构主链路。

实现重点不在“多做一套版本系统”，而在“补齐 identity 与选择策略”：把 `official-*` 与其对应 `personal` 副本绑定到同一“逻辑 Prompt 身份”，然后在首次编辑/首次改 trigger 时做自动分叉，再把注入端从固定静态 `PROMPTS` 升级为“按默认版本解析后的 prompt body”。这正好对应 OWNR-01~04。

规划阶段最应规避的是：把 ownership 逻辑散落到 UI 组件里。建议采用“领域命令 + 选择器”方式（延续 Phase 02 模式），让 UI 只做意图表达与提示展示。这样既满足低摩擦体验，也能在后续 TRIG/BKUP/LANG 阶段复用。

**Primary recommendation:** 以“官方 id 为锚点”的 fork-on-write 领域层为核心，一次性打通编辑分叉、默认版本存储、注入解析三段链路，避免后续重复改动。

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| WXT | ^0.20.18 | MV3 扩展工程骨架、entrypoints、defineContentScript/defineBackground | 项目已采用；文档明确 entrypoint/runtime 约束，适合增量演进 |
| Svelte | ^5.53.7 | options/content UI 交互 | 现有页面与 launcher 全部基于 Svelte 5 runes |
| WXT Storage (`storage.defineItem`) | WXT 内置（docs: @wxt-dev/storage 1.2.8） | versioned storage、migration、watch/fallback | 当前 `prompt-assets/storage.ts` 已采用，且 ownership 需要 schema 演进 |
| `@mr-cue/shared` | workspace:* | Prompt schema 与类型复用 | 现有 Prompt 类型已跨包共享，适合新增 ownership 字段/视图模型 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest | ^4.1.0 | 领域命令与选择器单测 | 验证 fork-on-write、fallback、一次性提示去重键 |
| Playwright | ^1.58.2 | options + content 端到端路径 | 验证“首次编辑自动分叉 + 默认注入版本生效” |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `storage.defineItem` versioning | 手写 `chrome.storage.local` 读写+迁移 | 需要自管元数据与迁移时序，风险更高 |
| 继续静态 `PROMPTS` 注入 | runtime 构建 unified prompt records | 静态方案无法满足 per-prompt 默认版本与 ownership |

**Installation:**
```bash
bun run --filter @mr-cue/extension typecheck
bun run --filter @mr-cue/extension test:unit
```

## Architecture Patterns

### Recommended Project Structure
```
apps/extension/src/
├── features/prompt-assets/
│   ├── ownership.ts              # fork-on-write 命令（新增）
│   ├── versioning.ts             # 默认启动版本解析（新增）
│   ├── storage.ts                # versioned item 扩展（已有，演进）
│   ├── selectors.ts              # official/personal 合流选择器（已有，扩展）
│   └── commands.ts               # personal CRUD（已有，保持）
├── entrypoints/options/
│   └── App.svelte                # 编辑入口、默认版本设置入口（已有，扩展）
└── entrypoints/content.ts        # launcher 注入时按默认版本解析（已有，扩展）
```

### Pattern 1: Fork-on-Write（首次写入自动分叉）
**What:** 对 `official` 记录的“编辑内容/编辑 trigger”统一走一个命令：若未存在副本则创建 `My Copy`，然后返回 personal 记录 id 并切换编辑目标。  
**When to use:** 用户在 options 端尝试修改 official 记录任何可写字段时。  
**Example:**
```typescript
// Source: existing command pattern in apps/extension/src/features/prompt-assets/commands.ts
// + BR-02 in docs/local-AIDP/core/06-业务规则与关键对象.md
export async function ensureMyCopyForEdit(officialId: string): Promise<string> {
  const personal = await personalPromptAssets.getValue();
  const existing = personal.find((item) => item.id === `personal-${officialId}`);
  if (existing) return existing.id;

  const official = OFFICIAL_PROMPT_CATALOG.find((item) => item.id === officialId);
  if (!official) throw new Error(`official prompt not found: ${officialId}`);

  const myCopy = {
    ...official,
    id: `personal-${official.id}`,
    updatedAt: new Date().toISOString(),
  };
  await personalPromptAssets.setValue([...personal, myCopy]);
  return myCopy.id;
}
```

### Pattern 2: Version Preference Resolution（注入前解析版本）
**What:** 注入时按“prompt identity + defaultVersion + 副本存在性”解析最终注入源。  
**When to use:** content launcher 触发注入前。  
**Example:**
```typescript
// Source: Injection context flow from apps/extension/src/entrypoints/content.ts
function resolveLaunchRecord(identityId: string, preferred: 'official' | 'my-copy'): PromptAsset {
  const official = OFFICIAL_PROMPT_CATALOG.find((item) => item.id === identityId);
  const myCopy = personalAssets.find((item) => item.id === `personal-${identityId}`);

  if (preferred === 'my-copy' && myCopy) return myCopy;
  if (!official) throw new Error(`official missing for identity: ${identityId}`);
  return official;
}
```

### Anti-Patterns to Avoid
- **在组件中直接写分叉逻辑：** 会造成 options/content 行为漂移；应集中在 feature 命令层。
- **用“标题/trigger”匹配 ownership：** 会因用户编辑导致 identity 漂移；必须以稳定 id 绑定。
- **在官方更新时尝试自动合并 My Copy：** 违反 BR-03 与本阶段范围。

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| 存储迁移 | 自定义版本字段与逐 key 迁移调度器 | `storage.defineItem(...version, migrations)` | WXT 已处理迁移执行时序与元数据 `v` |
| 扩展持久化 | `window.localStorage` 方案 | `chrome.storage` / WXT storage | Chrome 官方不推荐在扩展核心状态用 Web Storage；服务 worker 不可用 |
| 版本分叉状态机 | 复杂版本树与自动 merge 引擎 | `Official` + `My Copy` 双态模型 | v1 需求明确只需双版本所有权闭环 |

**Key insight:** 该阶段复杂度主要来自“一致性”，不是算法；应复用现有 selector/command 架构，而非引入新框架。

## Common Pitfalls

### Pitfall 1: 首次编辑判定不一致（内容与 trigger 两套逻辑）
**What goes wrong:** OWNR-01 满足但 OWNR-02 漏掉，或行为不同步。  
**Why it happens:** 编辑入口分散、缺少统一 fork 命令。  
**How to avoid:** 把“内容编辑/trigger 编辑”都路由到 `ensureMyCopyForEdit`。  
**Warning signs:** 单测只覆盖 body 编辑，不覆盖 trigger 变更。

### Pitfall 2: 官方更新覆盖 personal
**What goes wrong:** 重新构建 records 时把 personal 覆盖成官方数据。  
**Why it happens:** 用“同 id 覆盖合并”而不是“源隔离 + 选择解析”。  
**How to avoid:** 保持 official 只读常量、personal 独立 item，注入阶段仅做选择不做回写。  
**Warning signs:** 更新 official catalog 后 personal `updatedAt/body/trigger` 被动变化。

### Pitfall 3: 默认版本跨 Prompt 污染
**What goes wrong:** 用户在 A 设为 My Copy，B 也被隐式切换。  
**Why it happens:** 使用全局默认而非 per-prompt 偏好键。  
**How to avoid:** 存储结构使用 `Record<promptIdentity, versionPreference>`。  
**Warning signs:** E2E 中切换一个 Prompt 默认值后，其他 Prompt 注入源变化。

### Pitfall 4: 一次性提示去重键设计不稳
**What goes wrong:** 用户被重复提醒，或应该提醒时不提醒。  
**Why it happens:** 去重键未包含 `official.updatedAt/version` 维度。  
**How to avoid:** `noticeKey = promptId + officialUpdatedAt + noticeType`。  
**Warning signs:** 同一官方版本重复提示；官方版本变化后仍不提示。

## Code Examples

Verified patterns from official/project sources:

### Versioned Storage Item（当前项目已采用）
```typescript
// Source: apps/extension/src/features/prompt-assets/storage.ts
export const personalPromptAssets = storage.defineItem<PromptAsset[]>(
  'local:promptAssets.personal',
  { fallback: [], version: 1 },
);
```

### 官方只读 + 个人可写记录模型
```typescript
// Source: apps/extension/src/features/prompt-assets/selectors.ts
const officialRecords = [...officialAssets].map((asset) => ({
  asset,
  source: 'official' as const,
  readonly: true,
}));

const personalRecords = [...personalAssets].map((asset) => ({
  asset,
  source: 'personal' as const,
  readonly: false,
}));
```

### 注入链路上下文保留（可承载默认版本解析）
```typescript
// Source: apps/extension/src/entrypoints/content.ts
const result = injectPrompt({
  prompt: resolvedPrompt.body,
  contextState: resolveContextState(),
  doc: document,
  trigger: trigger ?? 'initial',
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| 注入使用 content 内静态 `PROMPTS` | 应迁移为 official/personal runtime 解析 | Phase 03 | 才能实现 OWNR-04 per-prompt 默认版本 |
| 官方与个人“只读提示”靠 UI 文案 | 需升级为“领域层硬边界 + UI 提示” | Phase 03 | 可保证 OWNR-03 不回退 |
| 单一 personal CRUD | 增加 fork-on-write 命令 | Phase 03 | 满足 OWNR-01/02 自动分叉 |

**Deprecated/outdated:**
- `PromptSeed[]` 静态注入列表：无法表达 ownership/versioning，需作为过渡实现尽快替换。

## Open Questions

1. **Prompt identity 映射是否采用 `personal-${officialId}` 命名约定还是新增显式字段？**
   - What we know: 现有 personal id 已是自由字符串，官方 id 稳定。
   - What's unclear: 后续 LANG/BKUP 是否需要更通用 identity 字段。
   - Recommendation: Phase 03 先用显式字段 `originOfficialId`（更稳），不依赖字符串解析。

2. **默认启动版本设置入口放在列表卡片、详情预览还是编辑区？**
   - What we know: 这是 `Claude's Discretion`；需低摩擦且不误触。
   - What's unclear: 当前 options 信息密度较高，新增控件可能拥挤。
   - Recommendation: 优先详情区（预览头部）放单选切换，列表仅显示当前默认标识。

3. **“官方已更新”一次性提示的持久化生命周期**
   - What we know: 同一 Prompt 同一官方版本仅提示一次。
   - What's unclear: 是否需要 TTL 或用户手动清除。
   - Recommendation: 先无 TTL，按 `promptId+officialUpdatedAt` 去重；后续再评估。

## Sources

### Primary (HIGH confidence)
- Project source: `apps/extension/src/features/prompt-assets/storage.ts` - `storage.defineItem` + versioned item 现状
- Project source: `apps/extension/src/features/prompt-assets/selectors.ts` - official/personal 合流与只读边界
- Project source: `apps/extension/src/features/prompt-assets/official-catalog.ts` - official 静态只读目录
- Project source: `apps/extension/src/entrypoints/content.ts` - launcher 注入链路与上下文保持
- Project source: `packages/shared/src/prompt-assets.ts` - 共享 Prompt schema 与 source 枚举
- WXT docs: https://wxt.dev/storage - defineItem/versioning/migrations 行为
- WXT docs: https://wxt.dev/guide/essentials/entrypoints - entrypoint 运行约束（runtime code in main）
- Chrome docs: https://developer.chrome.com/docs/extensions/reference/api/storage - storage 能力与约束

### Secondary (MEDIUM confidence)
- WXT docs: https://wxt.dev/guide/essentials/storage - 对 storage 方案选择的高层建议
- WXT docs: https://wxt.dev/guide/essentials/content-scripts - content script 生命周期与上下文约束

### Tertiary (LOW confidence)
- 无（本次关键结论均可由项目代码或官方文档直接验证）

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - 由项目 `package.json` 与 WXT/Chrome 官方文档共同验证
- Architecture: HIGH - 基于现有 Phase 02 实现模式与代码结构直接外推
- Pitfalls: MEDIUM-HIGH - 多数来自项目现状与规则约束，少量为工程经验性预警

**Research date:** 2026-03-17  
**Valid until:** 2026-04-16（30 days）
