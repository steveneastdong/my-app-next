/**
 * 把 h5 设计稿（750 宽）里的 px 换算成随屏幕缩放的长度：
 *   27px  ->  calc(27 * var(--h5-px))
 * `--h5-px` 在 styles/h5/base.scss 里定义为 min(100vw, 540px) / 750，
 * 效果与 game-sport-h5 的 flexible.js + postcss-pxtorem(rootValue 75) 一致，
 * 但不改根字号，所以不影响 Tailwind（rem）写的页面。
 *
 * 只处理 .scss 文件（h5 迁移过来的样式都是 scss），不动 globals.css 和 node_modules。
 * 需要保留真实像素时写大写 PX（如 1PX），不会被换算。
 */
// 负号要一起吃进 calc，否则会得到非法的 -calc(...)
const PX = /(-?\d*\.?\d+)px\b/g;
const URL = /url\([^)]*\)/g;

const convert = (value) => {
  if (!value.includes('px')) return value;
  // url() 里的内容（文件名可能带 px）原样保留
  const urls = [];
  const masked = value.replace(URL, (m) => `__URL${urls.push(m) - 1}__`);
  const out = masked.replace(PX, (m, n) => (Number(n) === 0 ? '0' : `calc(${n} * var(--h5-px))`));
  return out.replace(/__URL(\d+)__/g, (_, i) => urls[Number(i)]);
};

module.exports = () => ({
  postcssPlugin: 'postcss-h5-px',
  Once(root) {
    const file = root.source?.input?.file || '';
    // Turbopack 编译 scss 后会在文件名后追加 .css / .module.css（如 a.module.scss.module.css）
    if (!/\.scss(\.|$)/.test(file) || /node_modules/.test(file)) return;
    root.walkDecls((decl) => {
      // 自定义属性里定义 --h5-px 本身时不能再换算
      if (decl.prop === '--h5-px') return;
      decl.value = convert(decl.value);
    });
  },
});
module.exports.postcss = true;
