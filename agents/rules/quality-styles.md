---
title: 样式里的长度按设计稿的 px 换算
impact: MEDIUM
tags: quality, styles, scss, tailwind
---

## 样式里的长度按设计稿的 px 换算

**Impact: MEDIUM**

h5 的设计稿宽 750，页面上的长度都是设计稿上的 px 乘一个随屏幕宽度变化的系数。这个系数是 CSS 变量，只在 `app/globals.css` 的 `@theme` 里定义一次：Tailwind 里叫 `--spacing`，SCSS 里用的 `--h5-px` 是它的别名。构建时不再做任何换算。

**SCSS（从 h5 迁移来的样式）。** 设计稿上的 28px 写成 `calc(28 * var(--h5-px))`。直接写的 `28px` 就是真实的 28 像素，只用在不该随屏幕缩放的地方（细边框、照搬组件库的样式）。`fontStyle(27, 700, 33)` 这个 mixin 的字号和行高传设计稿上的数字，里面已经换算。`fontStyle` 等 mixin 已全局注入，可以直接用。颜色、渐变、投影写 `var(--color-primary)`、`var(--gradient-card)`、`var(--shadow-card)`，见 [quality-design-tokens](quality-design-tokens.md)。

**Tailwind（新写的组件）。** 主题在 `app/globals.css`，`--spacing` 就是设计稿上的 1px：

- `p-24`、`w-33`、`gap-10`、`leading-30`：间距、尺寸、行高
- `fs-28`：字号（项目自定义，Tailwind 自带的 `text-*` 字号不按设计稿换算，不要用）
- `radius-8`：圆角（项目自定义，`rounded-*` 同理不要用）
- 颜色、投影用设计变量的名字：`text-primary`、`bg-bg-chung`、`text-red-2q`、`shadow-card`
- 要真实像素时写任意值：`h-[1px]`

`features/games` 已整个迁到 Tailwind。其余模块继续用 SCSS，不要在同一个组件里混用两种写法。整个模块迁到 Tailwind 时，先在旧样式下逐元素记下位置和计算样式，改完在同一个页面、同一个状态下对比，再截图。

写 Tailwind 时容易错的地方：

- 任意值里的 px 是真实像素，要按设计稿换算的写 `--spacing(N)`：`shadow-[0_--spacing(5)_--spacing(35)_0_rgba(0,92,230,0.2)]`、`backdrop-blur-[--spacing(5)]`、`border-[length:--spacing(2)]`。`border-2` 是真实的 2 像素。
- 类名必须在源码里完整出现，拼出来的（`` `before:${SHADOW}` ``）不会生成样式。按状态切换时用两组互不重叠的完整类名，不要靠后写的类覆盖先写的。
- 工具类的优先级低于没有分层的样式（Swiper 自带的样式、h5 的全局样式）。要覆盖第三方类名时，在组件旁边放一个普通的 `.module.css`，数字写 `calc(var(--spacing) * N)`，见 `ui/banner-swiper.module.css`。
- `scale-*`、`translate-*` 改的是独立的 `scale`、`translate` 属性。过渡或动画作用在 `transform` 上时写 `[transform:scale(0.2)]`，否则不会动。
- `ease-out` 这些是 Tailwind 自己的曲线，和 CSS 关键字不是同一条。要和 h5 的过渡完全一样就写整条：`[transition:left_0.3s_ease-out,bottom_0.3s_ease-out]`。
- 背景图在 TSX 里 import 后用 `style={{ backgroundImage }}` 传；伪元素上的背景图用 CSS 变量传，见 `features/games/lobby/sections.tsx`。
- 有歧义的任意值带上类型：`font-[family-name:Roboto]`、`bg-[position:0_0]`。

**错误：**

```scss
.icon { width: 4.4vw; }
.title { font-size: 28px; }  // 想写设计稿上的 28，却成了固定 28 像素
```

```tsx
<div className="text-sm rounded-md p-[17px]" />
```

**正确：**

```scss
.icon { width: 33px; }                           // 固定 33 像素
.title { font-size: calc(28 * var(--h5-px)); }  // 设计稿上的 28
```

```tsx
<div className="fs-28 radius-8 p-24" />
```
