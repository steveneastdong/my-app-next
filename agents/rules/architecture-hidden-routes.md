---
title: 离开的页面只是被隐藏，状态要自己清
impact: HIGH
tags: architecture, nextjs, activity, state
---

## 离开的页面只是被隐藏，状态要自己清

**Impact: HIGH**

这个版本的 Next 用 React `<Activity>` 保留离开的路由：组件不卸载，state 和 DOM 都还在，只有 effect 会在隐藏时清理、再次显示时重跑。h5 是离开即卸载，所以凡是“离开就该消失”的东西都要在 effect 的清理函数里处理。

踩过的坑：游戏 iframe 离开 `/h5` 后还在后台运行；列表搜索词回到大厅后还在。

**错误（以为离开就卸载）：**

```tsx
const stage = readStage();
return <iframe src={stage.url} />;
```

**正确（隐藏时清空，显示时重读）：**

```tsx
const [stage, setStage] = useState<Stage | null>(null);
useLayoutEffect(() => {
  setStage(readStage());
  return () => setStage(null);
}, []);
if (!stage) return <div className={styles.wrapper} />;
```
