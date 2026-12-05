---
title: 行为以 h5 为准
impact: CRITICAL
tags: quality, h5-parity, migration
---

## 行为以 h5 为准

**Impact: CRITICAL**

这个项目的目标是功能与 `../game-sport-h5` 一致。改任何业务逻辑前先读 h5 里对应的文件。迁移来的代码在注释里写“对应 h5 xxx”。有意和 h5 不一致的地方必须在注释里写明原因。

接口参数、存储键名、URL 形式（如 `/games?category=1&supplier=1/PG`）都要和 h5 相同。发现 h5 本身有 bug 时先告诉用户，不要悄悄“修正”。

**错误（凭感觉改行为）：**

```typescript
// 热门游戏失败时也弹窗提示
```

**正确（对照 h5，并写明出处）：**

```typescript
/** 进入游戏；alert 为 true 时弹窗提示（h5 里热门游戏不提示） */
```
