---
title: 模块只能引用排在它前面的模块
impact: CRITICAL
tags: architecture, eslint, features, lib
---

## 模块只能引用排在它前面的模块

**Impact: CRITICAL**

依赖方向固定，反方向的引用会被 ESLint 报错（`eslint.config.mjs` 的 `FEATURE_DEPS`）：

```
lib ← shell ← betting ← sports ← sport-detail ← notes
              login、games 只依赖 shell
```

`lib` 不能引用 `features`。两个模块都要用的代码下沉到 `lib`，不要为了省事改 `FEATURE_DEPS`。

**错误（games 引用了 sports）：**

```typescript
// features/games/list/game-list.tsx
import { formatOdds } from "@/features/sports/utils";
```

**正确（公共代码放 lib）：**

```typescript
import { formatOdds } from "@/lib/sports/utils";
```
