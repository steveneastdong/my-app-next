"use client";

/**
 * 进入游戏后交给全屏容器（/h5）的内容，对应 h5 存在 localStorage / sessionStorage 里的同名 key：
 * 地址放 localStorage，厂商返回的启动页放 sessionStorage，所属厅放 localStorage（浮标“返回”按钮用）
 */
const URL_KEY = "__gameUrl";
const HTML_KEY = "__gameHtml";
const PLATFORM_KEY = "platform";

export type Stage = { url: string | null; html: string | null };

export const EMPTY_STAGE: Stage = { url: null, html: null };

/** 用 iframe 打开地址 */
export function saveStageUrl(url: string) {
  localStorage.setItem(URL_KEY, url);
  sessionStorage.removeItem(HTML_KEY);
}

/** 直接渲染厂商的启动页（token 原样记下，与 h5 一致） */
export function saveStageHtml(token: string, html: string) {
  localStorage.setItem(URL_KEY, token);
  sessionStorage.setItem(HTML_KEY, html);
}

/** 读取当前内容 */
export const readStage = (): Stage => ({ url: localStorage.getItem(URL_KEY), html: sessionStorage.getItem(HTML_KEY) });

export const setStagePlatform = (platform: string) => localStorage.setItem(PLATFORM_KEY, platform);
export const getStagePlatform = () => localStorage.getItem(PLATFORM_KEY);
