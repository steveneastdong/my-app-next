import { fileURLToPath } from "node:url";

// Tailwind 由 next.config.ts 里的 Turbopack loader 处理，这里只负责 h5 样式的 px 换算。
// Turbopack 在构建目录里加载本文件，插件需要用绝对路径
const h5Px = fileURLToPath(new URL("./scripts/postcss-h5-px.cjs", import.meta.url));

const config = {
  plugins: {
    [h5Px]: {},
  },
};

export default config;
