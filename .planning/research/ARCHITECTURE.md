# Architecture Research

**Domain:** Browser extension prompt launcher (Chrome MV3, WXT + Svelte)
**Researched:** 2026-03-13
**Confidence:** HIGH

## Standard Architecture

### System Overview

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                            UX / Entry Layer                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐  │
│  │ Popup Launcher  │   │ Asset Page (Options) │   │ Keyboard Commands    │  │
│  │ (quick invoke)  │   │ (edit/manage backup) │   │ (global trigger)     │  │
│  └────────┬────────┘   └──────────┬───────────┘   └──────────┬───────────┘  │
└───────────┼────────────────────────┼───────────────────────────┼──────────────┘
            │ runtime messaging      │ runtime messaging         │ command event
┌───────────▼────────────────────────▼───────────────────────────▼──────────────┐
│                        Application / Orchestration Layer                       │
├──────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │ Background Service Worker                                               │  │
│  │ - Command Router   - Prompt Selection/Rules   - Copy Generation        │  │
│  │ - Trigger Conflict Checks  - Import/Export      - Site Dispatch        │  │
│  └───────────────────────────────┬──────────────────────────────────────────┘  │
└───────────────────────────────────┼─────────────────────────────────────────────┘
                                    │ tabs/runtime messaging
┌───────────────────────────────────▼─────────────────────────────────────────────┐
│                           Site Execution Layer                                  │
├──────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │ Content Script Runtime                                                   │  │
│  │ - Adapter Registry (ChatGPT/Gemini/Claude)                              │  │
│  │ - Editor Locator + Injection Engine + Fallback Strategy                 │  │
│  └───────────────────────────────┬──────────────────────────────────────────┘  │
└───────────────────────────────────┼─────────────────────────────────────────────┘
                                    │ read/write
┌───────────────────────────────────▼─────────────────────────────────────────────┐
│                               Data Layer                                        │
├──────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐ │
│  │ Official Prompt Pack │  │ User Prompt Store    │  │ Preferences/Meta      │ │
│  │ (bundled, read-only) │  │ (My Copy + triggers) │  │ (lang/default choice) │ │
│  └──────────────────────┘  └──────────────────────┘  └──────────────────────┘ │
│              (assets)                     (chrome.storage.local/sync)         │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| `Popup Launcher UI` | Fast prompt search/select/invoke with minimal cognitive load | Svelte popup entrypoint + message calls to background |
| `Asset Page UI` | View official prompts, edit personal prompts, manage trigger/alias/default, backup IO | Svelte options/unlisted page + form validation |
| `Background Service Worker` | Central orchestration for commands, rules, storage access, and dispatch to active tab | MV3 background entrypoint (`defineBackground`) |
| `Prompt Domain Service` | Enforce `Pack × Level × Version`, My Copy generation, trigger conflict policy | Pure TypeScript service in shared/core module |
| `Trigger Resolver` | Normalize trigger/alias and detect collisions using minimal rule set | Deterministic map-based validator in background/domain |
| `Site Adapter Registry` | Route injection requests to site-specific DOM adapter | Hostname → adapter map (`chatgpt`, `gemini`, `claude`) |
| `Content Script Injection Engine` | Locate editor, inject text reliably, report success/failure | Content script + adapter strategy + retries/fallback |
| `Storage Repository` | Persist and read official+user merged prompt view and preferences | `chrome.storage` wrapper with schema versioning/migrations |
| `Backup Service` | Export/import user-owned prompt assets safely | JSON schema validation + `downloads`/file import path |

## Recommended Project Structure

```text
apps/
└── extension/
    └── src/
        ├── entrypoints/
        │   ├── background/
        │   │   ├── index.ts              # command/message entry
        │   │   └── handlers/             # invoke/edit/import/export handlers
        │   ├── content/
        │   │   ├── index.ts              # content bootstrap
        │   │   └── adapters/             # chatgpt/gemini/claude adapter impl
        │   ├── popup/                    # launcher UI
        │   └── options/                  # asset management UI
        ├── core/
        │   ├── prompt/                   # schema, selection, merge logic
        │   ├── trigger/                  # normalize + conflict checks
        │   └── usecases/                 # launch/edit/copy/backup workflows
        ├── infra/
        │   ├── messaging/                # typed contracts across contexts
        │   ├── storage/                  # repositories + migrations
        │   └── backup/                   # import/export implementation
        └── assets/
            └── prompts/
                ├── official/zh-CN/       # bundled prompt assets
                └── official/en/
packages/
└── shared/
    └── src/                              # reusable prompt schema/types/utilities
```

### Structure Rationale

- **`entrypoints/`**: isolates extension runtime boundaries (background/content/popup/options) per MV3 + WXT conventions.
- **`core/`**: keeps domain rules framework-agnostic and testable (especially `My Copy` ownership logic).
- **`infra/`**: isolates Chrome API details, so domain logic is not coupled to storage/messaging primitives.
- **`assets/prompts/official/`**: keeps official prompts immutable and versioned in repo.
- **`packages/shared/`**: allows schema and validators to be shared across extension contexts cleanly.

## Architectural Patterns

### Pattern 1: Background-Orchestrated Application Service

**What:** Make the background service worker the single privileged orchestrator for trigger handling, prompt selection, storage writes, and tab dispatch.
**When to use:** Always, for MV3 prompt launcher flows that cross UI/content/storage contexts.
**Trade-offs:** Centralized logic is easier to reason about, but requires disciplined message contracts to avoid a “god handler”.

**Example:**
```typescript
// background handler skeleton
onMessage('PROMPT_LAUNCH_REQUEST', async (payload) => {
  const prompt = await promptService.resolve(payload);
  return await dispatchToActiveTab({ type: 'INJECT_PROMPT', prompt });
});
```

### Pattern 2: Site Adapter Strategy for Injection

**What:** Define one adapter interface; implement per-site DOM logic (`ChatGPT`, `Gemini`, `Claude`) behind it.
**When to use:** Multi-site prompt launcher with unstable DOM/editor internals.
**Trade-offs:** More initial files, but failures are isolated and site expansion is additive.

**Example:**
```typescript
interface SiteAdapter {
  canHandle(url: URL): boolean;
  injectPrompt(text: string): Promise<'ok' | 'retryable-fail' | 'hard-fail'>;
}
```

### Pattern 3: Immutable Official + Generated My Copy

**What:** Keep official prompts read-only; generate user-owned `My Copy` on first edit or first trigger change.
**When to use:** Any product that must protect user prompt ownership while allowing official evolution.
**Trade-offs:** Slight data duplication, but clean ownership boundary and no accidental overwrite risk.

**Example:**
```typescript
if (!repo.hasMyCopy(promptId)) {
  await repo.createMyCopyFromOfficial(promptId);
}
await repo.updateMyCopy(promptId, patch);
```

## Data Flow

### Request Flow

```text
[User action: hotkey/popup select]
    ↓
[Background command router]
    ↓
[Prompt selection + trigger rules + version resolver]
    ↓
[tabs.sendMessage → content script]
    ↓
[Site adapter → editor locate → prompt injection]
    ↓
[Injection result ack]
    ↓
[UI feedback + optional usage event]
```

### State Management

```text
[Official prompt assets (read-only)]
                +
[chrome.storage user data + prefs]
                ↓ hydrate/merge
[Background in-memory cache]
      ↓ query via message
[Popup/Options UI]
      ↑ intent/actions
[Background handlers]
      ↓ persist
[chrome.storage + onChanged broadcast]
```

### Key Data Flows

1. **Prompt launch flow:** UI/command event → background resolve prompt (pack/level/lang/version) → content adapter injects.
2. **My Copy generation flow:** user edits official or changes trigger first time → background clones official to `My Copy` → applies patch → persists.
3. **Trigger conflict flow:** user saves trigger/alias → background normalizes and checks conflicts → conflict returns “modify prompt” hint (no priority graph).
4. **Backup flow:** export serializes user-owned assets only; import validates schema/version then merges without touching official assets.

## Build Order (Dependency-First)

1. **Define domain contract (`PromptSchema v1`, version semantics).**
   - Dependency: none.
   - Enables: storage repositories, validators, UI forms.

2. **Implement storage repository + migration shell.**
   - Dependency: schema contract.
   - Enables: reliable read/write for all other components.

3. **Implement background command/message router with typed contracts.**
   - Dependency: repository and domain interfaces.
   - Enables: end-to-end orchestration in one context.

4. **Implement one-site content adapter + injection engine (M2 target).**
   - Dependency: background dispatch contract.
   - Enables: first successful inject loop.

5. **Build popup quick launcher on top of existing launch API.**
   - Dependency: stable launch flow.
   - Enables: user-visible MVP invocation.

6. **Build asset page with My Copy and trigger/alias management (M3 target).**
   - Dependency: copy generation + conflict checks.
   - Enables: long-term prompt ownership.

7. **Add backup import/export and schema compatibility checks.**
   - Dependency: stable repository model.
   - Enables: user data portability and safety.

8. **Scale to multi-site adapters + fallback hardening (M4 target).**
   - Dependency: adapter interface + one-site proven flow.
   - Enables: ChatGPT/Gemini/Claude stable support.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k users | Keep single background orchestrator, static official assets, simple local storage model. |
| 1k-100k users | Add stronger schema migrations, adapter health diagnostics, and stricter message contract/version checks. |
| 100k+ users | Optimize storage footprint and adapter resiliency; ship prompt updates via signed extension releases (not remote code). |

### Scaling Priorities

1. **First bottleneck:** Site DOM breakage; fix via adapter isolation + fallback selector strategy.
2. **Second bottleneck:** Data model drift; fix via explicit `schema_version` and deterministic migrations.

## Anti-Patterns

### Anti-Pattern 1: Business Rules in Content Scripts

**What people do:** Put trigger resolution/version ownership logic directly in site scripts.
**Why it's wrong:** Rules become duplicated per site and harder to test; behavior diverges.
**Do this instead:** Keep domain rules in background/core; content scripts only execute site injection.

### Anti-Pattern 2: Treating Service Worker Memory as Source of Truth

**What people do:** Keep critical prompt state in global variables only.
**Why it's wrong:** MV3 service workers can shut down; in-memory state is lost.
**Do this instead:** Persist canonical state in `chrome.storage`; rebuild cache on wakeup.

### Anti-Pattern 3: Early Complex Trigger Priority System

**What people do:** Build weighted/precedence trigger graphs in P0.
**Why it's wrong:** High complexity with little user value; violates minimal launcher scope.
**Do this instead:** Detect collisions and prompt user to modify trigger/alias.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| ChatGPT Web App | Content script adapter with site-specific selectors | DOM evolves frequently; keep adapter versioned and isolated. |
| Gemini Web App | Content script adapter with same contract | Reuse injector API; keep separate selector strategy. |
| Claude Web App | Content script adapter with same contract | Ensure editor detection is robust before injection. |
| Chrome Extension APIs | `runtime`/`tabs`/`commands`/`storage`/`downloads` | Privileged APIs stay in background; typed messages across boundaries. |
| WXT Build Runtime | Entrypoints + generated manifest | Keep entrypoints one-level and explicit for maintainability. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Popup/Options ↔ Background | Runtime one-shot messages (typed payloads) | No direct storage mutations from UI. |
| Background ↔ Content Scripts | `tabs.sendMessage` request/ack | Content scripts return injection status only. |
| Core Domain ↔ Infra Storage | Repository interfaces | Enables testing without Chrome APIs. |
| Official Assets ↔ User Assets | Merge at read-time + copy-on-first-edit | Enforces `My Copy` ownership invariant. |

## Sources

- Chrome Extensions docs — Content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Chrome Extensions docs — Message passing: https://developer.chrome.com/docs/extensions/develop/concepts/messaging
- Chrome Extensions docs — Service worker basics: https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/basics
- Chrome Extensions docs — Service worker lifecycle: https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- Chrome Extensions docs — Storage API: https://developer.chrome.com/docs/extensions/reference/api/storage
- Chrome Extensions docs — Scripting API: https://developer.chrome.com/docs/extensions/reference/api/scripting
- WXT docs — Entrypoints: https://wxt.dev/guide/essentials/entrypoints.html
- WXT docs — Storage: https://wxt.dev/guide/essentials/storage.html
- WXT docs — Messaging: https://wxt.dev/guide/essentials/messaging.html
- Project docs: `docs/local-AIDP/README.md`, `docs/local-AIDP/core/01-项目总览.md`, `docs/local-AIDP/core/06-业务规则与关键对象.md`, `docs/local-AIDP/core/07-关键流程与状态流.md`, `docs/local-AIDP/core/08-技术约束与工程约定.md`

## Quality Gate Check

- [x] Components clearly defined with boundaries
- [x] Data flow direction explicit
- [x] Build order implications noted

---
*Architecture research for: Prompt Launcher browser extension*
*Researched: 2026-03-13*
