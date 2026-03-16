# E2E 调试与执行说明（WXT + Playwright）

## 1) 先构建可注入本地夹具的扩展

```bash
bun run --filter @mr-cue/extension build:e2e
```

该命令会启用 `WXT_PUBLIC_E2E=true`，使 content script 额外匹配：

- `http://127.0.0.1:4173/*`
- `http://localhost:4173/*`

## 2) 夹具服务说明

`playwright.config.ts` 已内置 `webServer`，执行 `test:e2e` 时会自动启动 `http://127.0.0.1:4173`，无需手工起服务。

## 3) 运行 E2E

首次执行前先安装 Playwright Chromium：

```bash
bun run --filter @mr-cue/extension test:e2e:install
```

然后执行：

```bash
bun run --filter @mr-cue/extension test:e2e
```

或可视化调试：

```bash
bun run --filter @mr-cue/extension test:e2e:headed
```

## 4) 失败证据产物

默认输出到：

- `apps/extension/test-results/playwright-results.json`
- `apps/extension/playwright-report/`
- trace/video/screenshot（失败时保留）

## 5) 运行时日志导出

在 content 页按下：

- `Ctrl + Shift + L`

会在控制台输出 `[mr-cue][event-dump]` JSON，可直接复制作为问题证据。

## 6) 本地开发门禁（推荐每次改动后）

```bash
bun run --filter @mr-cue/extension test:gate
```

它会顺序执行：

1. typecheck
2. unit tests
3. e2e tests（自动 build:e2e）
