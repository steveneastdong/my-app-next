---
title: 颜色、渐变和投影用设计变量，不写字面量
impact: MEDIUM
tags: quality, styles, design-tokens, scss, tailwind
---

## 颜色、渐变和投影用设计变量，不写字面量

**Impact: MEDIUM**

设计变量只在 `app/globals.css` 的 `@theme` 里定义一次，SCSS、Tailwind、TSX 里的内联样式读的是同一份。同一个颜色以前有十六进制、`rgb()`、Sass 变量好几种写法，改一个颜色要全项目搜。现在等于某个变量的颜色、渐变、投影必须写变量，`styles/design-tokens.test.ts` 会检查，`pnpm test` 会跑。

### 现有的变量

| 变量 | 值 | 用在哪 | Tailwind 类名示例 |
| --- | --- | --- | --- |
| `--color-primary` | `#35c0ff` | 主色：按钮、选中态、强调文字 | `text-primary`、`bg-primary` |
| `--color-secondary` | `#ff6f00` | 辅助色：橙色强调 | `text-secondary` |
| `--color-xnah-title` | `#6c7aab` | 次要文字：标签、说明 | `text-xnah-title` |
| `--color-text-thuong` | `#5a5a5a` | 正文 | `text-text-thuong` |
| `--color-bg-chung` | `#f0faff` | 页面底色 | `bg-bg-chung` |
| `--color-green-2q` | `#00b31d` | 赢、成功 | `text-green-2q` |
| `--color-red-2q` | `#d40000` | 输、失败、错误 | `text-red-2q` |
| `--color-blue-2q` | `#4098d8` | 标题、链接、进行中 | `text-blue-2q` |
| `--color-xanh-xam-title` | `#484c6f` | 深色标题 | `text-xanh-xam-title` |
| `--color-line` | `#b4dfff` | 分隔线、浅色边框 | `border-line` |
| `--color-mask` | `#0000008c` | 弹层后面的遮罩 | `bg-mask` |
| `--color-glow` | `#0066ff40` | 卡片下面的蓝色投影 | 写在投影的任意值里 |
| `--shadow-card` | 见 `app/globals.css` | 卡片投影 | `shadow-card` |
| `--shadow-inner-glow` | 见 `app/globals.css` | 面板、输入框、数字键盘内侧的一圈蓝色光晕 | `shadow-inner-glow` |
| `--gradient-card` | 白 → 透明 | 卡片底：上白下透，露出页面底色 | `bg-(image:--gradient-card)` |
| `--gradient-panel` | 白 → 页面底色 | 弹层、面板的底 | `bg-(image:--gradient-panel)` |
| `--gradient-primary` | `#02b7f0` → `#8cc4f8` | 蓝色按钮、选中的页签 | `bg-(image:--gradient-primary)` |
| `--gradient-button` | `#5de1ff` → `#3075f2` | 确认按钮 | `bg-(image:--gradient-button)` |
| `--gradient-button-active` | `#0084fc` → `#0048cb` | 确认按钮按下 | `bg-(image:--gradient-button-active)` |
| `--gradient-button-light` | `#fefeff` → `#c1dcff` | 取消按钮、禁用的确认按钮 | `bg-(image:--gradient-button-light)` |

前 9 个颜色沿用 h5 的变量名（h5 里是 `$color-primary`、`$xnah-title` 这样的 Sass 变量），从 h5 搬样式时把 `$名字` 换成 `var(--color-名字)`。

设计稿 px 的换算系数也只有 `--spacing` 一个定义，SCSS 里用的 `--h5-px` 是它的别名，写法见 [quality-styles](quality-styles.md)。

### 怎么写

- SCSS：`color: var(--color-primary)`、`box-shadow: var(--shadow-card)`、`background: var(--gradient-card)`。渐变变量可以和图片一起写在多层背景里。
- Tailwind：`text-primary`、`bg-bg-chung`、`shadow-card`。任意值里写 `var(--color-glow)`。
- TSX 里按状态算出来的颜色：`style={{ color: "var(--color-red-2q)" }}`。
- 白色、黑色直接写 `#fff`、`#000`。

### 什么时候加变量

一个颜色、渐变或投影有明确的用途、并且不止一个模块在用，才加变量（渐变和投影以出现三次为准）：在 `@theme` 里加一行并注释用途，在上面的表里加一行。加完后单测会把所有等于它的字面量列出来，一起换掉。

只用一两次的颜色照 h5 的值写字面量。项目里还有 170 种左右这样的颜色，一多半只出现一次，不要把它们“就近”换成某个变量：那会改变画面，和 h5 不一致。字号、圆角也还没有收成变量。层级有单独的一套变量，见 [quality-z-index](quality-z-index.md)。

### 例外

- `app/global-error.tsx` 替换的是整个根布局，样式表可能没加载，颜色只能写死。

**错误（等于变量的值又写了一遍）：**

```scss
.title { color: #4098D8; }
.card { box-shadow: 0 calc(3 * var(--h5-px)) calc(20 * var(--h5-px)) 0 rgba(0, 102, 255, 0.25); }
```

```tsx
<span style={{ color: win ? "#00B31D" : "#D40000" }} />
```

**正确：**

```scss
.title { color: var(--color-blue-2q); }
.card { box-shadow: var(--shadow-card); }
```

```tsx
<span style={{ color: win ? "var(--color-green-2q)" : "var(--color-red-2q)" }} />
```
