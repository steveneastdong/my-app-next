---
title: 本地开发环境
impact: HIGH
tags: reference, dev-server, production
---

## 本地开发环境

**Impact: HIGH**

| 命令 | 后端 | 地址 |
| --- | --- | --- |
| `pnpm dev` | 测试环境（`.env.development`） | http://localhost:3000 |
| `pnpm dev:prod` | **线上环境**（`.env.production`），真实数据 | http://localhost:3002 |

注意事项：

- 3002 通常是用户自己开着的开发服务器。不要杀掉它，需要重启时请用户来做。
- 开发服务器运行时不要执行 `next build`，两者共用 `.next`，会把开发服务器的路由表弄坏（表现为所有页面 404）。
- 连着线上后端时，不要提交真实登录、不要过验证码、不要下真实注单。需要登录后的状态时拦截 `/member/*` 请求来模拟，测试完清掉写进 localStorage 的数据。
- 不要读取或输出 `token` 的值，只判断有没有。
- 改了 `next.config.ts` 后 Next 会自己重载，不用手动重启。
