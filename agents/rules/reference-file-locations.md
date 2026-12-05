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
| 请求失败的错误类型 | `lib/api-error.ts` |
| 服务端取数 | `lib/server.ts`，各模块的 `core/server.ts` |
| 登录信息 | `lib/session.ts` |
| 本地存储键名 | `lib/storage.ts` |
| FB 体育数据源 | `lib/fb-api.ts` |
| 体育公共类型、常量、赔率、投注单状态 | `domain/sports/` |
| 钱包余额 | `domain/wallet.ts` |
| 弹窗、加载、错误页、数字键盘、轮播 Banner | `ui/` |
| 模块依赖规则 | `eslint.config.mjs` 的 `boundaryRules` |
| 图片 | 只有一个模块用的在 `features/<模块>/assets/`，共用的在 `assets/` |
| 设计变量（颜色、渐变、投影、层级、设计稿 px 的换算系数） | `app/globals.css` 的 `@theme`；`--h5-px` 是 `--spacing` 的别名 |
| h5 原项目（行为参照） | `../game-sport-h5` |
| Next 文档（写 Next 代码前必读） | `node_modules/next/dist/docs/` |
