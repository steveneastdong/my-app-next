---
title: SCSS 里直接写设计稿的 px
impact: MEDIUM
tags: quality, styles, scss
---

## SCSS 里直接写设计稿的 px

**Impact: MEDIUM**

h5 的设计稿宽 750。SCSS Modules 里直接写设计稿上的 px，由 `scripts/postcss-h5-px.cjs` 换算。不想被换算的值写大写 `PX`。`$color-primary` 等变量和 mixin 已全局注入，可以直接用。Tailwind 只处理 `app/globals.css`，业务样式不要用 Tailwind 类名。

**错误：**

```scss
.icon { width: 4.4vw; }
```

**正确：**

```scss
.icon { width: 33PX; }   // 固定 33 像素，不换算
.title { font-size: 28px; } // 设计稿上的 28，会被换算
```
