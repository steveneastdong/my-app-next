---
title: 需要登录的数据只在浏览器里请求
impact: HIGH
tags: data, auth, session
---

## 需要登录的数据只在浏览器里请求

**Impact: HIGH**

与 h5 一致，`token` 和 `userName` 存在 localStorage，服务端拿不到。所以余额、注单、进入游戏这类接口只能在客户端组件里通过 `lib/request.ts` 请求。登录信息的读写走 `lib/session.ts`，需要登录的页面用 `RequireLogin` 包住。

**错误（在服务端组件或 `server.ts` 里取用户数据）：**

```tsx
export default async function Page() {
  const balance = await getBalance(); // 服务端没有 token，一定失败
}
```

**正确（客户端组件里请求）：**

```tsx
"use client";
export function Balance() {
  const balance = useWallet((s) => s.balance);
  useEffect(() => void refreshBalance(), []);
}
```
