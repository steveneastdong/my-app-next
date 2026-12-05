---
title: app/ 只做组装
impact: HIGH
tags: architecture, app-router
---

## app/ 只做组装

**Impact: HIGH**

`app/` 下的路由文件只做三件事：取服务端数据、放 `<Suspense>`、引用 `features/` 里的组件。业务逻辑、状态、样式都放在对应的 `features/<模块>/` 里。

**错误（页面里写业务）：**

```tsx
// app/(site)/games/page.tsx
export default async function Page() {
  const menu = await fetch(...).then((r) => r.json());
  const games = menu.filter(...).map(...);
  return <div className={styles.list}>...</div>;
}
```

**正确（页面只组装）：**

```tsx
export default async function GamesLobbyPage() {
  const [shell, lobby] = await Promise.all([getShellData(), getLobbyData()]);
  return (
    <GameProvider initialGames={lobby.games}>
      <WithHeader data={shell}>
        <Banner initialList={lobby.banners} />
        <Sections />
      </WithHeader>
    </GameProvider>
  );
}
```
