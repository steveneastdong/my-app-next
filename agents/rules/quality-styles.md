---
title: 样式里的数字都按设计稿的 px 写
impact: MEDIUM
tags: quality, styles, scss, tailwind
---

## 样式里的数字都按设计稿的 px 写

**Impact: MEDIUM**

h5 的设计稿宽 750。不管写 SCSS 还是 Tailwind，数字都直接写设计稿上的 px，换算到屏幕由工具完成。

**SCSS（从 h5 迁移来的样式）。** 由 `scripts/postcss-h5-px.cjs` 换算。不想被换算的值写大写 `PX`。`$color-primary` 等变量和 mixin 已全局注入，可以直接用。

**Tailwind（新写的组件）。** 主题在 `app/globals.css`，`--spacing` 就是设计稿上的 1px：

- `p-24`、`w-33`、`gap-10`、`leading-30`：间距、尺寸、行高
- `fs-28`：字号（项目自定义，Tailwind 自带的 `text-*` 字号不按设计稿换算，不要用）
- `radius-8`：圆角（项目自定义，`rounded-*` 同理不要用）
- 颜色与 SCSS 变量同名：`text-primary`、`bg-bg-chung`、`text-red-2q`
- 要真实像素时写任意值：`h-[1px]`

已有的模块继续用 SCSS，不要在同一个组件里混用两种写法。整个模块迁到 Tailwind 时，要逐页截图和迁移前对比。

**错误：**

```scss
.icon { width: 4.4vw; }
```

```tsx
<div className="text-sm rounded-md p-[17px]" />
```

**正确：**

```scss
.icon { width: 33PX; }       // 固定 33 像素，不换算
.title { font-size: 28px; }  // 设计稿上的 28，会被换算
```

```tsx
<div className="fs-28 radius-8 p-24" />
```
