---
title: 注释用中文，只写“为什么”
impact: MEDIUM
tags: quality, comments
---

## 注释用中文，只写“为什么”

**Impact: MEDIUM**

代码注释是中文，界面文案是越南语。注释只解释代码本身看不出来的原因，不要复述代码在做什么。

**错误：**

```typescript
// 设置展开状态为 true
setExpanded(true);
```

**正确：**

```typescript
// 指针按下时已被外层捕获，浏览器会把 click 派发给外层而不是按下的图标
if (e.type === "pointerup" && d.action) actions[d.action]();
```
