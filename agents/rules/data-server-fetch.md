---
title: 公开数据在服务端取并缓存，失败返回 null
impact: HIGH
tags: data, cache, server
---

## 公开数据在服务端取并缓存，失败返回 null

**Impact: HIGH**

不需要登录的数据在各模块的 `core/server.ts` 里用 `"use cache"` + `cacheLife` + `cacheTag` 取。取数失败返回 `null`，组件拿到 `null` 后让浏览器再请求一次，不要让整页报错。缓存标签沿用 README 里列出的那几个。

**错误（失败直接抛出，页面进 error.tsx）：**

```typescript
export async function getLobbyData() {
  const res = await fetch(url);
  if (!res.ok) throw new Error("failed");
  return res.json();
}
```

**正确：**

```typescript
export async function getLobbyData() {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-games");
  const menu = await send(gameRequests.menu()); // 失败时是 null
  return { games: menu && buildGames(menu) };
}
```
