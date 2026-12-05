---
title: 本地存储键名用 lib/storage.ts 的常量
impact: MEDIUM
tags: data, storage, h5-parity
---

## 本地存储键名用 lib/storage.ts 的常量

**Impact: MEDIUM**

多个模块共用的 localStorage / sessionStorage 键名不要手写字符串，用 `LocalKey`、`SessionKey`。键名的值必须和 h5 一致，不能改：两边共用同一份数据，App 内嵌页也会读写。

- 登录信息（token、userName）走 `lib/session.ts`，不要直接读写。
- 只在单个模块内使用的键定义在各自模块里（如 `features/games/play/stage-store.ts`）。
- `app/layout.tsx` 首屏前的内联脚本只能写字面量，改键名时要一起改。

**错误：**

```typescript
localStorage.getItem("oddsType");
```

**正确：**

```typescript
import { LocalKey } from "@/lib/storage";
localStorage.getItem(LocalKey.OddsType);
```
