# GSD-07 开源治理与发布文档基线

> 来源：`docs/设计母稿.md` 第 15、17、18 节 + M5/M6

## TL;DR

- 本文定义开源发布最低文档集、README 结构与版本治理基线。
- M5 要求“陌生开发者可理解并跑起”，M6 要求“商店说明与产品一致”。
- 所有影响用户资产的结构变更必须配迁移说明。

## 1. 开源文档清单

### 1.1 核心文档

- `README.md`
- `LICENSE`
- `ROADMAP.md`
- `CHANGELOG.md`

### 1.2 治理文档

- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`
- `SECURITY.md`

### 1.3 协作模板

- `.github/ISSUE_TEMPLATE/bug_report.md`
- `.github/ISSUE_TEMPLATE/feature_request.md`
- `.github/PULL_REQUEST_TEMPLATE.md`

### 1.4 产品与内容文档

- `docs/project-design.md`
- `docs/prompt-asset-rules.md`
- `docs/pack-mapping.md`
- `docs/prompt-submission-guide.md`
- `docs/versioning-policy.md`

### 1.5 开发文档

- `docs/dev-setup.md`
- `docs/architecture.md`
- `docs/site-adapters.md`
- `docs/storage-schema.md`
- `docs/release-process.md`

### 1.6 商店与对外说明

- `docs/privacy.md`
- `docs/store-copy.md`
- `docs/permissions-rationale.md`

## 2. README 首页结构建议

- 一句话介绍
- 支持站点
- 4 Pack 简介
- 为什么不是重型 Prompt 管理器
- 快速安装
- 使用动图/GIF
- 数据与隐私说明
- Roadmap
- Prompt 贡献入口

## 3. 版本治理建议

- 使用语义化版本
- 每次发布必须更新 `CHANGELOG`
- Prompt 重要变更记录兼容说明
- 任何影响用户资产的数据结构变更必须附迁移说明

## 4. M5/M6 对发布成熟度要求

- M5：陌生开发者应能看懂、跑起、理解贡献路径
- M6：商店说明应与产品行为一致；可提审或上架
