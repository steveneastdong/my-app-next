import type { NextConfig } from "next";

/**
 * 读取必需的后端地址。没配或者不是 http(s) 地址时直接报错，让 next dev / next build 当场失败：
 * 少了它们 /member、/file 的转发不会生效，站点所有接口和图片都是 404，不能等到线上才发现。
 */
function requiredUrl(name: "APP_PROXY_MEMBER" | "APP_FILE_URL") {
  const value = process.env[name]?.trim();
  if (!value || !/^https?:\/\/\S+$/.test(value)) {
    throw new Error(`环境变量 ${name} ${value ? "不是 http(s) 地址" : "没有配置"}，说明见 .env.example`);
  }
  return value.replace(/\/$/, "");
}
const member = requiredUrl("APP_PROXY_MEMBER");
const files = requiredUrl("APP_FILE_URL");

/**
 * 所有响应都带的安全响应头。
 * 没有限制脚本来源（script-src）：那需要每次请求生成 nonce，页面就不能再静态生成或缓存，
 * 而且 PG 等厂商的游戏启动页是整段内联脚本。这里只加不影响现有功能的几项。
 */
const securityHeaders = [
  // 不允许被其他站点用 iframe 嵌入（防点击劫持）；禁用 <object>/<embed>；禁止用 <base> 改写相对地址
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // 不让浏览器猜测文件类型
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 跳到其他站点时只带域名，不带完整地址
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // 页面用不到的设备能力一律关闭
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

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
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // 与 h5 一致：根路径跳到体育首页。放在这里而不是 app/page.tsx，跳转在路由层完成，不用渲染页面
  async redirects() {
    return [{ source: "/", destination: "/sports", permanent: false }];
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
        { source: "/member/:path*", destination: `${member}/member/:path*` },
        { source: "/file/:path*", destination: `${files}/:path*` },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
