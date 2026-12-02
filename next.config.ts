import type { NextConfig } from "next";

const trim = (url?: string) => url?.replace(/\/$/, "");
const member = trim(process.env.APP_PROXY_MEMBER);
const files = trim(process.env.APP_FILE_URL);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // h5 迁移过来的 scss 可直接使用 $color-primary 等变量和 mixin
  sassOptions: {
    additionalData: '@use "@/styles/h5/variables" as *;',
  },
  turbopack: {
    rules: {
      // Tailwind 只处理 app/globals.css，h5 迁移来的 scss 不经过它（否则 :global 等写法会被破坏）
      "*.css": {
        condition: { path: /^app\/globals\.css$/ },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 与 h5 的线上部署一致：浏览器始终请求同源的 /member、/file，由服务端转发到后端
  async rewrites() {
    return {
      // 游戏列表沿用 h5 的地址 /games?category=1&supplier=1/PG，
      // 在服务端改写到 /games/list/1/1/PG，这样列表页能按参数整页服务端渲染（大厅 /games 仍是静态页）
      beforeFiles: [
        {
          source: "/games",
          has: [
            { type: "query", key: "category", value: "(?<category>[^/]+)" },
            { type: "query", key: "supplier", value: "(?<gameType>[^/]+)/(?<platform>[^/]+)" },
          ],
          destination: "/games/list/:category/:gameType/:platform",
        },
      ],
      afterFiles: [
        ...(member ? [{ source: "/member/:path*", destination: `${member}/member/:path*` }] : []),
        ...(files ? [{ source: "/file/:path*", destination: `${files}/:path*` }] : []),
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
