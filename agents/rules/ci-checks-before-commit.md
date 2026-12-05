---
title: 提交前跑 lint、typecheck、test
impact: HIGH
tags: ci, lint, typecheck
---

## 提交前跑 lint、typecheck、test

**Impact: HIGH**

CI（`.github/workflows/ci.yml`）在推送到 `main` 或提 PR 时跑 lint、typecheck、test，最后做一次生产构建。前三项本地提交前先跑一遍（构建不要在本地跑，开发服务器运行时执行 `next build` 会弄坏它，见 [reference-local-dev](reference-local-dev.md)）：

```bash
pnpm lint
pnpm typecheck
pnpm test
```

类型错误先修，它常常是测试失败的根因。不要用 `as any`、`@ts-ignore` 或 eslint 豁免绕过。确实需要豁免时写明理由。
