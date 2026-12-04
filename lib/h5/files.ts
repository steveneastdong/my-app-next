/** 后端静态文件前缀：浏览器请求同源 /file，由 next.config.ts 转发（与 h5 线上一致） */
export const FILE_BASE = "/file";

/** 拼接后端返回的图片路径，如 /picture/xxx */
export const fileUrl = (path?: string | null) => (path ? `${FILE_BASE}${path}` : "");

/** 静态图 CDN 域名（分类头图等），h5 中写死为 thang.2qwin.top；可用 NEXT_PUBLIC_IMG_CDN 覆盖 */
const IMG_CDN = (process.env.NEXT_PUBLIC_IMG_CDN || "https://thang.2qwin.top").replace(/\/$/, "");

/** CDN 上的静态图路径 */
export const formatImgPath = (path: string) => `${IMG_CDN}/file${path}`;
