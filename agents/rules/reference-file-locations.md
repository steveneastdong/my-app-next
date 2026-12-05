---
title: 关键文件位置
impact: LOW
tags: reference, files
---

## 关键文件位置

**Impact: LOW**

| 要找的东西 | 位置 |
| --- | --- |
| 路由 | `app/(site)/`（`(site)` 是路由分组，不出现在地址里） |
| 根路径跳转、接口转发、安全响应头 | `next.config.ts` |
| 浏览器端请求（登录过期、维护统一处理） | `lib/request.ts` |
| 服务端取数 | `lib/server.ts`，各模块的 `server.ts` |
| 登录信息 | `lib/session.ts` |
| 本地存储键名 | `lib/storage.ts` |
| FB 体育数据源 | `lib/fb-api.ts` |
| 体育公共类型、常量、工具 | `lib/sports/` |
| 弹窗 | `features/shell/modal.tsx` |
| 模块依赖规则 | `eslint.config.mjs` 的 `FEATURE_DEPS` |
| px 换算 | `scripts/postcss-h5-px.cjs` |
| h5 原项目（行为参照） | `../game-sport-h5` |
| Next 文档（写 Next 代码前必读） | `node_modules/next/dist/docs/` |
