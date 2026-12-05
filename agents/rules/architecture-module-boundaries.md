---
title: 下层不能引用上层，业务模块之间互不引用
impact: CRITICAL
tags: architecture, eslint, features, domain, lib
---

## 下层不能引用上层，业务模块之间互不引用

**Impact: CRITICAL**

依赖方向固定，违反的引用会被 ESLint 报错（规则在 `eslint.config.mjs`）：

```
分层：      lib ← ui ← domain ← features ← app
业务模块：  彼此平级，互不引用；只有外壳 shell 可以被其他模块引用
```

下层不能引用上层：`lib` 不能引用 `ui`、`domain` 和 `features`，`ui` 不能引用 `domain` 和 `features`，`domain` 不能引用 `features`。业务模块（`features/*`）彼此平级，互不引用；只有外壳 `shell` 可以被其他模块引用，`shell` 自己不引用其他模块。

两个模块都要用的代码往下沉：含业务的放 `domain`（如体育的赔率、投注单状态、钱包），不含业务的界面组件放 `ui`，其余放 `lib`。不要为了省事放宽 ESLint 规则。

**错误（games 引用了 sports）：**

```typescript
// features/games/list/game-list.tsx
import { formatOdds } from "@/features/sports/utils";
```

**正确（共用的业务代码放 domain）：**

```typescript
import { formatOdds } from "@/domain/sports/utils";
```
