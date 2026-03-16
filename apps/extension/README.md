# WXT + Svelte

This template should help get you started developing with Svelte in WXT.

## Monorepo Context

- This extension app now lives in `apps/extension`.
- Root workspace is managed by `bun workspaces` + `turbo`.
- Focused commands from repo root:
  - `bun run dev:extension`
  - `bun run --filter @mr-cue/extension build`
  - `bun run --filter @mr-cue/extension test`

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Svelte](https://marketplace.visualstudio.com/items?itemName=svelte.svelte-vscode).

## Testing & Debug Baseline

- Unit/logic: `bun run --filter @mr-cue/extension test:unit`
- Type safety: `bun run --filter @mr-cue/extension typecheck`
- E2E (extension): `bun run --filter @mr-cue/extension build:e2e` then `bun run --filter @mr-cue/extension test:e2e`
- Local gate (dev): `bun run --filter @mr-cue/extension test:gate`
- E2E guide: `apps/extension/e2e/README.md`

### Observability

- Structured runtime logs are enabled in extension entrypoints
- Press `Ctrl+Shift+L` on target pages to dump recent runtime events JSON in console
- Optional Sentry envs:
  - `WXT_PUBLIC_SENTRY_DSN`
  - `WXT_PUBLIC_APP_VERSION`
- Optional MSW dev switch:
  - `WXT_PUBLIC_USE_MSW=true`
