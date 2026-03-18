# Phase 02: Prompt Assets - Research

**Researched:** 2026-03-16
**Domain:** WXT + Svelte 5 browser extension prompt asset management
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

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

### Deferred Ideas (OUT OF SCOPE)
- 官方版本迭代时提供 Git diff 类快速对比（hover/click popup）——归入 Phase 03: Ownership & Versioning。
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ASST-01 | User can browse official prompts grouped by Pack and Level (`Lite`, `Full`, `Pro`) | 需要建立共享 PromptAsset schema、官方资产只读数据源、按 Pack -> Level 的双层分组选择器与列表渲染模式 |
| ASST-02 | User can preview full prompt content before injection | 需要在资产页提供详情/预览面板，支持完整 body、触发词、标签、元信息展示，并与注入入口解耦 |
| ASST-03 | User can create, edit, and delete personal prompt assets in the asset page | 需要本地持久化、版本化 storage item、个人资产表单 schema、删除确认策略、official/personal 来源隔离 |
| ASST-04 | User can search personal and official prompts by title, trigger, and tags | 需要统一索引模型、内存派生搜索结果、相关性排序、空结果态与清空搜索动作 |
</phase_requirements>

## Summary

这个阶段的关键不是“再做一个列表页”，而是先把 Prompt 资产的领域模型、存储边界和入口边界定稳。当前仓库已经有 P1 的 content launcher、popup entrypoint、WXT + Svelte 5 基础骨架，以及极简 `PromptAsset` 类型雏形，但还没有正式的资产页、没有正式 storage 层、也没有 official/personal 资产分层。因此，Phase 02 最应该先规划的是：资产页落在哪个 extension entrypoint、共享 schema 放哪里、official 与 personal 如何合并成单一查询视图、以及哪些状态持久化、哪些只做页面内临时状态。

结合 WXT 官方文档、Chrome Extension 官方文档和项目内既有约束，最稳妥的方案是：把“Prompt Assets”做成 extension 的 `options` 页面而不是继续塞进 content launcher 或 action popup；把资产 schema 提升到 `packages/shared`；把持久化统一建立在 WXT 内建 `storage.defineItem` 之上，并从一开始加版本号；把 official prompt catalog 作为打包内静态只读资产，把 personal prompts 存进 `storage.local`；在 UI 上采用“左侧分组列表 + 右侧预览/编辑区”的双栏结构，搜索只在当前已加载资产集合上做本地派生过滤和排序，不引入后台索引服务。

这一规划能直接满足 ASST-01~04，并且为后续 Phase 03 的 `Official` / `My Copy` 继承关系预留演进空间。尤其重要的是，本阶段不要过早实现 version diff、云同步、复杂筛选器或 trigger 冲突系统；这些都已有明确的后续归属。P2 只需要把“看、搜、预览、维护个人资产”做扎实。

**Primary recommendation:** 把 Prompt Assets 实现为 `options` 页面中的本地优先资产管理界面，采用共享 schema + WXT `storage.defineItem` + official 静态目录 / personal 本地存储的双源合并架构。

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| WXT | `^0.20.18` | 浏览器扩展构建、entrypoint、manifest 生成 | 当前 extension 已采用；官方推荐 content/options/popup/background 按 entrypoint 管理 |
| Svelte | `^5.53.7` | 资产页 UI、表单、预览、派生状态 | 当前 UI 技术栈已确定，避免混入第二套前端框架 |
| `@wxt-dev/module-svelte` | `^2.0.4` | WXT 中集成 Svelte | 当前已启用，属于标准配套 |
| WXT Storage (`storage` / `storage.defineItem`) | WXT 内建，对应 `@wxt-dev/storage` `1.2.8` 文档 | 类型安全存储、watch、迁移、fallback | WXT 官方推荐的 storage wrapper，适合 MV3 和后续 schema 演进 |
| Chrome Extension `storage` permission | Chrome 官方 API | 持久化个人 prompt 资产与页面偏好 | 官方标准扩展持久化方式，service worker / options / content 都可访问 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest | `^4.1.0` | 领域逻辑、搜索、分组、存储适配器测试 | 新增资产 domain 与 selector 时必须补单测 |
| Playwright | `^1.58.2` | options 页面或 popup 级 E2E | 验证 CRUD、搜索、预览的真实交互链路时使用 |
| `packages/shared` | workspace package | 共享 Prompt schema、常量、纯函数 | 当 extension UI 与未来 desktop 端需要复用模型时使用 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `options` 页面作为资产页 | `popup` 页面 | popup 会在失焦时自动关闭，不适合长文预览与 CRUD 表单流程 |
| `storage.local` + `defineItem` | 原生 `chrome.storage.*` 直接封装 | 原生 API 可行，但会重复写类型、默认值、迁移和 watch 逻辑 |
| official 静态 catalog + personal local store | 把 official 也落到 storage | official 数据没有用户可变性，放静态资源更清晰，也避免首次安装写库迁移 |
| 本地派生搜索 | 后台索引 / 复杂全文检索 | 本阶段数据量小，增加后台索引是过度设计 |

**Installation:**
```bash
bun run --filter @mr-cue/extension check
```

说明：本阶段不需要新增第三方库即可落地；重点是启用 manifest `storage` permission、补 entrypoint 与共享模块。

## Architecture Patterns

### Recommended Project Structure
```text
apps/extension/src/
├── entrypoints/
│   ├── content.ts               # 现有 launcher 内容脚本
│   ├── background.ts            # 现有后台入口
│   └── options/
│       ├── index.html           # 新资产页入口
│       ├── main.ts              # options 页面挂载
│       ├── App.svelte           # 资产页根组件
│       └── app.css              # 页面级样式
├── features/
│   └── prompt-assets/
│       ├── components/          # 列表、预览、表单、搜索栏
│       ├── storage.ts           # personal prompts / UI prefs storage items
│       ├── official-catalog.ts  # 官方资产加载
│       ├── selectors.ts         # 分组、搜索、排序纯函数
│       ├── commands.ts          # CRUD 用例函数
│       └── types.ts             # extension 侧 feature 类型
└── tests/
    └── prompt-assets/           # 新增 domain tests

packages/shared/src/
├── prompt-assets.ts             # 共享 PromptAsset schema / 常量 / guards
└── index.ts                     # 对外导出
```

### Pattern 1: Shared Domain Schema First
**What:** 先把 Prompt 领域对象提到 `packages/shared`，由 extension 各 entrypoint 共用。
**When to use:** 只要一个对象会同时出现在 content launcher、assets page、未来 desktop 或 backup/import 流程中。
**Example:**
```typescript
// packages/shared/src/prompt-assets.ts
export type PromptPack = 'understand' | 'design' | 'diagnose' | 'refine';
export type PromptLevel = 'lite' | 'full' | 'pro';
export type PromptSource = 'official' | 'personal';

export interface PromptAsset {
  id: string;
  title: string;
  pack: PromptPack;
  level: PromptLevel;
  lang: 'zh-CN' | 'en';
  description: string;
  body: string;
  trigger: string;
  aliases: string[];
  tags: string[];
  updatedAt: string;
}

export interface PromptAssetRecord {
  asset: PromptAsset;
  source: PromptSource;
  readonly: boolean;
}
```

来源：项目既有业务规则要求最小字段集包含 `id/title/pack/level/lang/description/body/trigger/aliases/use_case/capability_tags/version/status/updated_at`，见 `docs/local-AIDP/core/06-业务规则与关键对象.md`。

### Pattern 2: Official and Personal as Two Sources, One View Model
**What:** official catalog 与 personal store 分开存，UI 层合并为统一 `PromptAssetRecord[]` 再做搜索、分组、渲染。
**When to use:** 同一页既要浏览只读官方资产，又要维护可写个人资产时。
**Example:**
```typescript
interface PromptAssetRecord {
  asset: PromptAsset;
  source: 'official' | 'personal';
  readonly: boolean;
}

export function buildAssetRecords(
  official: PromptAsset[],
  personal: PromptAsset[]
): PromptAssetRecord[] {
  return [
    ...official.map((asset) => ({ asset, source: 'official' as const, readonly: true })),
    ...personal.map((asset) => ({ asset, source: 'personal' as const, readonly: false }))
  ];
}
```

这样可以在 P2 保持官方与个人完全分离，又不会阻碍 P3 再引入 `My Copy` 关系。

### Pattern 3: Versioned Storage Items for Personal Assets
**What:** 使用 `storage.defineItem` 定义 typed storage item，并从一开始配置 `version` 与 `fallback`。
**When to use:** 对个人 prompts、页面偏好、筛选状态等所有会长期演进的本地数据。
**Example:**
```typescript
import { storage } from '#imports';
import type { PromptAsset } from '@mr-cue/shared';

export const personalPromptAssets = storage.defineItem<PromptAsset[]>(
  'local:promptAssets.personal',
  {
    fallback: [],
    version: 1
  }
);

export const promptAssetsUiState = storage.defineItem(
  'local:promptAssets.ui',
  {
    fallback: {
      searchQuery: '',
      selectedAssetId: null as string | null,
      activePack: null as string | null
    },
    version: 1
  }
);
```

来源：WXT Storage 文档说明 `storage.defineItem` 可提供 fallback、watch、version/migrations，且调用时会自动执行迁移。

### Pattern 4: Options Page for Long-Lived Asset Management
**What:** 将资产管理页放在 extension `options` entrypoint，而不是 popup 或 content script UI。
**When to use:** 需要长文预览、编辑表单、多区块浏览、不会因失焦而被销毁的页面时。
**Example:**
```html
<!-- apps/extension/src/entrypoints/options/index.html -->
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Prompt Assets</title>
    <meta name="manifest.open_in_tab" content="true" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

来源：Chrome 官方 options page 文档；其行为比 popup 更适合持久管理页，而 popup 会在失焦时自动关闭。

### Pattern 5: Pure Selectors for Search, Grouping, and Ranking
**What:** 搜索、相关性排序、Pack/Level 分组全部写成纯函数，不和 Svelte 组件耦合。
**When to use:** 所有需要可测试、可复用的 UI 派生数据逻辑。
**Example:**
```typescript
export function searchAssets(records: PromptAssetRecord[], query: string): PromptAssetRecord[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return records;

  return records
    .map((record) => ({
      record,
      score:
        (record.asset.title.toLowerCase().includes(normalized) ? 3 : 0) +
        (record.asset.trigger.toLowerCase().includes(normalized) ? 2 : 0) +
        (record.asset.tags.some((tag) => tag.toLowerCase().includes(normalized)) ? 1 : 0)
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.record.asset.title.localeCompare(b.record.asset.title))
    .map((entry) => entry.record);
}
```

### Anti-Patterns to Avoid
- **把资产页继续塞进 content script launcher：** 会把站点注入 UI 与资产管理职责耦合，且受宿主页面样式/焦点影响。
- **把 popup 当成正式资产管理页：** popup 失焦即关闭，不利于长 prompt 预览、表单编辑和删除确认。
- **直接把 official 资产写进 personal store：** 会模糊只读/可写边界，给 P3 的 `My Copy` 带来迁移成本。
- **在 Svelte 组件内部手写大量搜索排序逻辑：** 难测、难复用、容易状态漂移。
- **无版本号的本地 schema：** 后续加入 ownership/versioning 时会增加迁移风险。

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| 扩展本地存储封装 | 自己包一层 `chrome.storage` 的类型系统、默认值、监听器 | WXT `storage.defineItem` | 官方已支持 fallback、watch、version/migrations，重复造轮子没有收益 |
| 资产管理页入口机制 | 在 popup/content 里做半永久页面外壳 | WXT `options` entrypoint | 官方标准 entrypoint，更适合长时交互 |
| 被宿主页污染的注入 UI 样式隔离 | 手写命名空间 class 和 reset | WXT `createShadowRootUi` + `cssInjectionMode: 'ui'` | 项目 skill 与 WXT 文档都推荐 Shadow DOM 做隔离 |
| 复杂全文搜索系统 | 后台索引、远程检索、数据库式查询 | 内存派生搜索 + 相关性分数 | 本阶段字段少、数据量可控，本地筛选足够 |
| 弹窗保活交互 | 自己绕 popup 自动关闭限制 | 不用 popup 做主资产页 | Chrome popup 行为是平台约束，不适合对抗 |

**Key insight:** 这个领域真正复杂的不是渲染列表，而是“存储边界 + 演进边界 + extension 入口边界”。这些都已有平台标准方案，应该直接采用。

## Common Pitfalls

### Pitfall 1: 选错资产页入口
**What goes wrong:** 把资产页做进 popup 或 content launcher，结果预览长内容不稳定、编辑中失焦关闭、与宿主页互相影响。
**Why it happens:** 误把“离用户近”理解成“都放 popup/content”。
**How to avoid:** 正式资产管理使用 `options` 页面；content launcher 只保留快速检索与注入。
**Warning signs:** 需要在 popup 里做多步表单、确认弹层、长文本滚动、草稿恢复时，方案已经偏了。

### Pitfall 2: official 与 personal 资产混存
**What goes wrong:** 后续无法区分哪些能编辑、哪些能覆盖、哪些应该参与 `My Copy` 迁移。
**Why it happens:** 图省事，把所有资产扁平保存到一个可写列表。
**How to avoid:** P2 就保持“双源单视图”：official 静态只读，personal 本地可写。
**Warning signs:** 代码里开始出现 `isOfficial ? ...` 的大量条件分支同时又允许直接修改原对象。

### Pitfall 3: 没有从一开始做 storage versioning
**What goes wrong:** 到 P3/P5 加 ownership、backup/import、语言扩展时，需要写高风险一次性迁移脚本。
**Why it happens:** 觉得 v1 数据结构“先跑通再说”。
**How to avoid:** `storage.defineItem(..., { version: 1 })` 从第一版就加上。
**Warning signs:** 存储 key 已经上线，但 schema 定义里没有版本元信息。

### Pitfall 4: 搜索逻辑耦合 UI，导致结果不稳定
**What goes wrong:** 不同组件各算一遍过滤、排序和分组，结果不一致，难以写单测。
**Why it happens:** 直接在 Svelte 模板或 `$derived` 里堆业务规则。
**How to avoid:** 把搜索、排序、分组抽成纯 selector，并为 title/trigger/tags 匹配单独写测试。
**Warning signs:** 搜索 query 改动时，选中项、列表顺序、空状态提示彼此不一致。

### Pitfall 5: 忽略 MV3/service worker 的同步监听要求
**What goes wrong:** 未来如果 background 参与资产同步或打开 options 页，事件可能在 service worker 重启后漏接。
**Why it happens:** 在 `defineBackground` 里先做异步初始化再注册监听器。
**How to avoid:** 所有 background listener 顶层同步注册，异步逻辑放进 handler 内部。
**Warning signs:** background 中出现 `await` 后才 `browser.runtime.onMessage.addListener(...)`。

### Pitfall 6: content UI 样式泄漏
**What goes wrong:** launcher 或未来页面内入口按钮被站点 CSS 覆盖，或反过来污染页面。
**Why it happens:** 直接 append 普通 DOM 容器到页面。
**How to avoid:** 页面注入 UI 使用 Shadow DOM；而资产页本身使用 options 页面，不依赖宿主站点。
**Warning signs:** 在 ChatGPT / Gemini / Claude 上出现字体、按钮、间距异常不一致。

## Code Examples

Verified patterns from official sources:

### Define an Options Page Entrypoint
```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Prompt Assets</title>
    <meta name="manifest.open_in_tab" content="true" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```
Source: https://developer.chrome.com/docs/extensions/develop/ui/options-page and https://wxt.dev/guide/essentials/entrypoints

### Define a Typed Storage Item
```typescript
import { storage } from '#imports';

export const personalPromptAssets = storage.defineItem('local:promptAssets.personal', {
  fallback: [],
  version: 1
});

export const unwatch = personalPromptAssets.watch((nextValue) => {
  console.log('prompt assets changed', nextValue.length);
});
```
Source: https://wxt.dev/storage and https://wxt.dev/guide/essentials/storage

### Content Script UI with Shadow DOM
```typescript
import './launcher.css';

export default defineContentScript({
  matches: ['*://*/*'],
  cssInjectionMode: 'ui',
  async main(ctx) {
    const ui = await createShadowRootUi(ctx, {
      name: 'mr-cue-launcher',
      position: 'inline',
      anchor: 'body',
      onMount: (container) => {
        const button = document.createElement('button');
        button.textContent = 'Open';
        container.append(button);
      }
    });

    ui.mount();
  }
});
```
Source: https://wxt.dev/guide/essentials/content-scripts and `wxt-browser-extensions` skill `ui-use-shadow-dom`

### Synchronous Background Listener Registration
```typescript
export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message).then(sendResponse);
    return true;
  });
});
```
Source: https://wxt.dev/guide/essentials/entrypoints and `wxt-browser-extensions` skill `svc-register-listeners-synchronously`

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| 直接手写 `chrome.storage` 封装 | WXT 内建 `storage` / `storage.defineItem` | WXT 0.20.x 文档现状 | 更适合类型安全、fallback、watch、migrations |
| 把扩展所有界面都塞进 popup | popup 用于短操作，options/sidepanel 用于长流程 | Chrome MV3 时代已稳定 | 资产管理类界面应选择 options，而不是 popup |
| 注入 UI 直接挂普通 DOM | WXT `createShadowRootUi` | WXT 0.20+ 内容脚本 UI 模式 | 更好隔离站点样式与事件 |

**Deprecated/outdated:**
- 用 popup 承载完整资产管理：并非技术上不能做，但从平台交互特性上已经不是当前推荐路径。
- 使用 Web Storage (`window.localStorage`) 持久化扩展核心数据：Chrome 官方明确不推荐，service worker 也不可用。

## Open Questions

1. **official prompt catalog 采用源码 TS 常量还是静态 JSON 资源？**
   - What we know: 两者都可行；当前仓库尚未建立正式资产目录。
   - What's unclear: 后续是否会由非代码流程维护官方 prompt 文本。
   - Recommendation: 若短期由开发者维护，先用 TS 常量模块；若计划让文案迭代频繁，优先静态 JSON 并在 feature loader 层解析。

2. **资产页是否需要从 launcher 直接跳转进入？**
   - What we know: Chrome 官方支持 `runtime.openOptionsPage()`，popup 也可链接到 options。
   - What's unclear: 当前产品是否希望在 launcher 内提供“管理资产”入口。
   - Recommendation: 规划中预留，但不要把它作为 P2 阻塞项；先完成独立 options 资产页。

3. **搜索结果相关性分数是否需要更细颗粒度规则？**
   - What we know: 本阶段只要求 title/trigger/tags，相关性优先。
   - What's unclear: 是否需要前缀匹配优先、精确 trigger 提升等更细规则。
   - Recommendation: 规划为简单可测的权重模型（title > trigger > tags），后续通过测试和真实使用再细化。

4. **P2 是否提前纳入 `My Copy` 字段？**
   - What we know: `My Copy` 属于 Phase 03，P2 不应实现完整 ownership/versioning。
   - What's unclear: schema 是否要提前预留关联字段。
   - Recommendation: 可以在 shared 类型里预留可选 `source` / `originOfficialId` 扩展位，但不要在 P2 任务里实现自动复制逻辑。

## Sources

### Primary (HIGH confidence)
- https://wxt.dev/guide/essentials/entrypoints - 检查 WXT entrypoint 结构、content/background/options/popup 约束
- https://wxt.dev/guide/essentials/content-scripts - 检查 content script UI、Shadow DOM、context invalidation、SPA 处理
- https://wxt.dev/guide/essentials/storage - 确认 WXT 对存储方案的推荐方向
- https://wxt.dev/storage - 核查 `storage.defineItem`、watch、versioning、fallback、bulk operations
- https://developer.chrome.com/docs/extensions/reference/api/storage - 核查 `chrome.storage` 权限、配额、area、onChanged、MV3 约束
- https://developer.chrome.com/docs/extensions/develop/ui/options-page - 核查 options page 用途与 manifest 声明方式
- https://developer.chrome.com/docs/extensions/develop/ui/add-popup - 核查 popup 自动关闭行为与适用场景

### Secondary (MEDIUM confidence)
- `D:/dev/projects/chromeextensions/mr-cue/docs/local-AIDP/core/06-业务规则与关键对象.md` - 业务字段、Prompt/Version 规则
- `D:/dev/projects/chromeextensions/mr-cue/docs/local-AIDP/core/07-关键流程与状态流.md` - 注入、个人化、状态机边界
- `D:/dev/projects/chromeextensions/mr-cue/docs/local-AIDP/core/08-技术约束与工程约定.md` - WXT + Svelte + Bun + 质量门禁
- `D:/dev/projects/chromeextensions/mr-cue/.agents/skills/wxt-browser-extensions/references/ui-use-shadow-dom.md` - 注入 UI 样式隔离模式
- `D:/dev/projects/chromeextensions/mr-cue/.agents/skills/wxt-browser-extensions/references/store-use-define-item.md` - storage item 最佳实践
- `D:/dev/projects/chromeextensions/mr-cue/.agents/skills/wxt-browser-extensions/references/svc-register-listeners-synchronously.md` - MV3 background 监听规范

### Tertiary (LOW confidence)
- 无。本次关键结论均可由官方文档或项目内约束直接支撑。

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - 当前仓库已锁定 WXT + Svelte + Bun，且官方文档对 entrypoint/storage 模式明确
- Architecture: HIGH - options 页面、shared schema、defineItem、双源单视图均有强约束和直接文档支撑
- Pitfalls: HIGH - 来自 Chrome/WXT 官方行为约束与项目内已有 skill 规则，验证充分

**Research date:** 2026-03-16
**Valid until:** 2026-04-15
