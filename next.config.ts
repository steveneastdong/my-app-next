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
    return [
      ...(member ? [{ source: "/member/:path*", destination: `${member}/member/:path*` }] : []),
      ...(files ? [{ source: "/file/:path*", destination: `${files}/:path*` }] : []),
    ];
  },
};

export default nextConfig;
