# GSD-06 技术路线与架构基线

> 来源：`docs/设计母稿.md` 第 11 节 + 第 16 节

## TL;DR

- 技术路线是 `WXT + Svelte + Manifest V3`，先通最小注入链路再做多站点稳定化。
- 风险中心在 DOM 变化、富文本兼容、输入行为差异、数据演进兼容。
- 已给出推荐仓库结构与 M2~M4 的工程推进节奏。

## 1. 技术选型

- 框架：`WXT`
- UI：`Svelte`
- 规范：`Manifest V3`
- 核心链路：`content script + local storage + commands(按需)`

## 2. 技术目标

- 优先跑通注入链路
- 保持工程简单且可扩展
- 将复杂度控制在最小可用范围

## 3. 主要技术风险

- Web LLM 输入框 DOM 结构差异与频繁变化
- 富文本输入框与光标行为兼容问题
- 多站点适配测试成本
- 本地数据结构演进兼容问题

## 4. 推荐仓库结构（v1）

```text
project-root/
  extension/
    entrypoints/
    components/
    lib/
    assets/
  prompts/
    understand/
    design/
    diagnose/
    refine/
  docs/
    project-design.md
    prompt-asset-rules.md
    pack-mapping.md
    prompt-submission-guide.md
    architecture.md
    storage-schema.md
    release-process.md
    privacy.md
  .github/
    ISSUE_TEMPLATE/
    PULL_REQUEST_TEMPLATE.md
  README.md
  LICENSE
  CONTRIBUTING.md
  CODE_OF_CONDUCT.md
  SECURITY.md
  ROADMAP.md
  CHANGELOG.md
```

## 5. 工程阶段建议

- M2：先单站点最小注入（验证数据读取 + 输入框识别 + 文本注入）
- M3：补齐调用闭环与个人资产页能力
- M4：抽象站点适配层，三站点逐步稳定化
