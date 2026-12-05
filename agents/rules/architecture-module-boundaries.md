---
title: 下层不能引用上层，模块只能引用排在它前面的模块
impact: CRITICAL
tags: architecture, eslint, features, lib
---

## 下层不能引用上层，模块只能引用排在它前面的模块

**Impact: CRITICAL**

依赖方向固定，反方向的引用会被 ESLint 报错（`eslint.config.mjs` 的 `FEATURE_DEPS`）：

```
分层：      lib ← ui ← features ← app
业务模块：  shell ← betting ← sports ← sport-detail ← notes
            login 只依赖 shell，games 不依赖任何模块
```

下层不能引用上层：`lib` 不能引用 `ui` 和 `features`，`ui` 不能引用 `features`。两个模块都要用的代码往下沉：不含业务的界面组件放 `ui`，其余放 `lib`。不要为了省事改 `FEATURE_DEPS`。

**错误（games 引用了 sports）：**

```typescript
// features/games/list/game-list.tsx
import { formatOdds } from "@/features/sports/utils";
```

**正确（公共代码放 lib）：**

```typescript
import { formatOdds } from "@/lib/sports/utils";
```
