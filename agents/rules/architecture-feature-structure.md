---
title: 模块内部结构统一：core/ 放数据层，样式放在组件旁边
impact: HIGH
tags: architecture, features, core, styles
---

## 模块内部结构统一：core/ 放数据层，样式放在组件旁边

**Impact: HIGH**

每个 `features/<模块>/` 都是同一个形状，找代码时不用先猜这个模块是怎么摆的：

```
features/<模块>/
  core/               数据层，不放界面组件和样式
    api.ts            浏览器端请求
    server.ts         服务端取数（"use cache"）
    shared.ts         服务端和浏览器共用的接口定义、数据整理
    types.ts / constants.ts
    store.ts(x)       状态（zustand store、context provider）
    其他纯函数、hook，以及同名的 .test.ts
  <界面区域>/         组件多的模块按界面区域分子目录（如 games 的 lobby、list、play）
  <模块>-view.tsx     模块入口，app/ 引用它
  styles/             整个模块共用的全局样式表（h5 迁来的 .scss）
```

- `api`、`server`、`shared`、`types`、`constants`、`store` 这几个文件名只出现在 `core/` 里。
- 组件少的模块（`betting`、`login`、`shell`）界面文件平铺在模块根目录，不用为了分而分。
- 组件专用的 `.module.scss` 放在组件旁边；只有一个区域用的样式放在那个区域的子目录里。
- 只属于某个界面区域的逻辑（如 `games/play/use-game-entry.ts`）留在那个区域，不用搬进 `core/`。

前两条由 `features/structure.test.ts` 检查，`pnpm test` 会跑。

**错误（数据层文件平铺在模块根目录，样式集中在别处）：**

```
features/sport-detail/
  api.ts
  types.ts
  header.tsx
  styles/header.module.scss
```

**正确：**

```
features/sport-detail/
  core/api.ts
  core/types.ts
  header/header.tsx
  header/header.module.scss
```
