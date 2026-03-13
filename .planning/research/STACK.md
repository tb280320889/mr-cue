# Stack Research

**Domain:** Lightweight prompt launcher browser extension (ChatGPT / Gemini / Claude)
**Researched:** 2026-03-13
**Confidence:** HIGH (stack), MEDIUM-HIGH (tooling variants)

> This is the **standard 2025-style stack** for this domain, with versions verified against current official sources at research time.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| Manifest V3 | MV3 | Extension platform baseline | MV3 is the modern Chrome extension model with service workers and stricter security; this is the default baseline for new extensions. | HIGH |
| WXT | 0.20.18 | Extension framework, build, dev, packaging | WXT is the most practical modern stack for MV3 extension DX (file-based entrypoints, fast dev loop, multi-browser targeting). | HIGH |
| `@wxt-dev/module-svelte` | 2.0.4 | Integrate Svelte into WXT | Keeps Svelte integration first-class inside WXT and avoids custom Vite wiring. | HIGH |
| Svelte | 5.53.11 | Popup/options/asset-page UI | Svelte 5 keeps UI runtime light and is well aligned with “lightweight launcher” goals (small bundles, simple component state). | HIGH |
| TypeScript | 5.9.3 | Type safety for prompts, adapters, storage schema | Prevents schema drift and adapter regressions across three rapidly-changing target sites. | HIGH |
| Bun | 1.3.10 | Package manager + scripts runtime | Fast installs/scripts and matches repo policy (`Bun-first`) for consistent developer workflow. | HIGH |
| `@wxt-dev/storage` | 1.2.8 | Typed extension storage abstraction | Gives predictable browser storage access with better ergonomics than hand-rolled storage wrappers. | HIGH |

### Supporting Libraries

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| Zod | 4.3.6 | Runtime validation for `Prompt Schema v1` and backup import | Always: validate imported JSON and migration input before write. | HIGH |
| Fuse.js | 7.1.0 | Lightweight fuzzy search for prompt assets | Use for fast local search in asset page without backend search service. | HIGH |
| `@wxt-dev/i18n` | 0.2.5 | i18n helper for extension messaging | Use when shipping `zh-CN` + `en` consistently across popup/options/notifications. | HIGH |
| Dexie | 4.3.0 | IndexedDB abstraction for larger local datasets | Add only if prompt/history volume grows beyond comfortable `storage.local` patterns. | MEDIUM-HIGH |
| `webextension-polyfill` | 0.12.0 | Promise-based browser API polyfill | Use only when writing non-WXT shared code that must run across browser API variants. | MEDIUM |

### Development Tools

| Tool | Version | Purpose | Notes | Confidence |
|------|---------|---------|-------|------------|
| Vitest | 4.1.0 | Unit/integration tests | Fast TS-native tests for parser, schema, trigger conflict, and adapter utilities. | HIGH |
| `@testing-library/svelte` | 5.3.1 | Component behavior tests | Use for popup/asset-page interaction tests (focus on behavior, not implementation). | HIGH |
| `@playwright/test` | 1.58.2 | E2E for injection flow | Use bundled `chromium` channel for extension tests; validates real content-script behavior. | HIGH |
| `svelte-check` | 4.4.4 | Svelte + TS static checks | Keep in CI to catch type/template regressions early. | HIGH |
| web-ext | 9.4.0 | Firefox smoke-run/build helper (optional) | Optional until Firefox support is in-scope; useful for cross-browser hardening stage. | MEDIUM-HIGH |

## Installation (Bun-first)

```bash
# Bootstrap (greenfield)
bun create wxt@0.20.18 prompt-launcher

# Core runtime libs
bun add @wxt-dev/storage@1.2.8 zod@4.3.6 fuse.js@7.1.0 @wxt-dev/i18n@0.2.5

# Core dev libs
bun add -d @wxt-dev/module-svelte@2.0.4 svelte@5.53.11 typescript@5.9.3 svelte-check@4.4.4 vitest@4.1.0 @testing-library/svelte@5.3.1 @playwright/test@1.58.2

# E2E browser (Playwright)
bunx playwright install chromium
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Default | Confidence |
|----------|-------------|-------------|------------------|------------|
| Extension framework | WXT 0.20.18 | Plasmo 0.90.5 | Plasmo is viable, but WXT currently offers cleaner low-level extension control and aligns better with minimal/custom adapter architecture. | MEDIUM-HIGH |
| UI layer | Svelte 5 | React-based popup stack | React is fine, but usually heavier for this product shape and unnecessary for a minimal launcher UX. | MEDIUM-HIGH |
| Local persistence | `@wxt-dev/storage` first | Dexie-first architecture | Dexie-first is overkill at P0; start with simple typed storage and add IndexedDB complexity only when needed. | HIGH |
| Test stack | Vitest + Playwright | Jest + Puppeteer | Vitest integrates better with modern Vite/WXT stacks; Playwright has direct extension testing guidance. | HIGH |

## What NOT to Use

| Avoid | Why | Use Instead | Confidence |
|-------|-----|-------------|------------|
| Manifest V2 / background pages | Legacy model, worse resource behavior, and not the forward path for new Chrome extension work. | Manifest V3 + service worker background. | HIGH |
| Remote-hosted executable JS in extension | MV3 security model disallows remote code execution patterns in packaged extensions. | Bundle all executable code at build time via WXT. | HIGH |
| Blocking `webRequest` architecture for this product | Adds complexity and is unnecessary for prompt launch/injection use cases. | DOM adapter + content script injection pipeline. | HIGH |
| `localStorage` as source-of-truth for prompt assets | Fragile across contexts and poor for schema/versioned data evolution. | `@wxt-dev/storage` with schema version + migrations. | HIGH |
| Heavy cloud/account/team features in P0 | Directly conflicts with “lightweight launcher” scope and increases compliance/auth burden early. | Local-first + import/export backup first. | HIGH |
| Forcing unsupported Vite major versions against WXT compatibility range | Can introduce subtle build/plugin breakage in extension toolchain. | Follow WXT-supported Vite range (currently up to Vite 7 in WXT metadata) or let WXT manage Vite internally. | MEDIUM-HIGH |

## Stack Patterns by Variant

**If MVP is Chrome-first and lightweight (recommended):**
- Use `WXT + Svelte + @wxt-dev/storage + Zod + Fuse.js`.
- Because this minimizes moving parts while preserving reliability and future migration paths.

**If cross-browser support (Firefox) becomes milestone scope:**
- Keep browser API calls abstracted (`@wxt-dev/browser`/polyfill boundary), add `web-ext` smoke runs.
- Because browser differences should stay inside adapter and runtime boundary layers.

**If prompt corpus grows large (e.g., >1k prompts + metadata):**
- Add Dexie-backed indexed storage for search/filter performance.
- Because `storage.local` ergonomics are great early, but indexed query workloads eventually benefit from IndexedDB.

## Version Compatibility

| Package A | Compatible With | Notes | Confidence |
|-----------|------------------|-------|------------|
| `wxt@0.20.18` | `@wxt-dev/module-svelte@2.0.4` | Module peer requires WXT `>=0.18.6`; this pairing is safe. | HIGH |
| `@wxt-dev/module-svelte@2.0.4` | `svelte@5.x` | Module peer requires Svelte `>=5`. | HIGH |
| `vitest@4.1.0` | Node `>=20`, Vite `^6/^7/^8` | Good fit for modern WXT/Svelte TypeScript projects. | HIGH |
| `wxt@0.20.18` | Vite `^5.4.19 || ^6.3.4 || ^7.0.0` | Prefer this range unless WXT announces Vite 8 compatibility. | HIGH |
| `@playwright/test@1.58.2` | Chromium extension testing | Use bundled `chromium` channel for side-load extension tests. | HIGH |

## Sources

- WXT official docs (`v0.20.18`) — framework capabilities and current package versions: https://wxt.dev
- npm registry (`wxt@0.20.18`) — dependency/compatibility metadata (including Vite range): https://registry.npmjs.org/wxt/latest
- npm registry (`@wxt-dev/module-svelte@2.0.4`) — peer requirements for WXT/Svelte: https://registry.npmjs.org/@wxt-dev/module-svelte/latest
- npm registry (`svelte@5.53.11`): https://registry.npmjs.org/svelte/latest
- npm registry (`typescript@5.9.3`): https://registry.npmjs.org/typescript/latest
- npm registry (`@wxt-dev/storage@1.2.8`): https://registry.npmjs.org/@wxt-dev/storage/latest
- npm registry (`zod@4.3.6`): https://registry.npmjs.org/zod/latest
- npm registry (`fuse.js@7.1.0`): https://registry.npmjs.org/fuse.js/latest
- npm registry (`@wxt-dev/i18n@0.2.5`): https://registry.npmjs.org/@wxt-dev/i18n/latest
- npm registry (`dexie@4.3.0`): https://registry.npmjs.org/dexie/latest
- npm registry (`vitest@4.1.0`): https://registry.npmjs.org/vitest/latest
- npm registry (`@testing-library/svelte@5.3.1`): https://registry.npmjs.org/@testing-library/svelte/latest
- npm registry (`@playwright/test@1.58.2`): https://registry.npmjs.org/@playwright/test/latest
- Chrome official docs (Manifest V3 goals and constraints): https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3
- Playwright official docs (Chrome extension testing approach): https://playwright.dev/docs/chrome-extensions
- Bun official release feed (`bun-v1.3.10`): https://api.github.com/repos/oven-sh/bun/releases/latest

---
*Stack research for: prompt launcher browser extension domain*
*Researched: 2026-03-13*
