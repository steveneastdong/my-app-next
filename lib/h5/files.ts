/** 后端静态文件前缀：浏览器请求同源 /file，由 next.config.ts 转发（与 h5 线上一致） */
export const FILE_BASE = "/file";

/** 拼接后端返回的图片路径，如 /picture/xxx */
export const fileUrl = (path?: string | null) => (path ? `${FILE_BASE}${path}` : "");

/** h5 中写死在 CDN 上的静态图（分类头图等） */
export const formatImgPath = (path: string) => `https://thang.2qwin.top/file${path}`;
