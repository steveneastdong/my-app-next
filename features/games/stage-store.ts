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

let cached: Stage = EMPTY_STAGE;

/** 读取当前内容；内容不变时返回同一个对象（给 useSyncExternalStore 用） */
export function readStage(): Stage {
  const url = localStorage.getItem(URL_KEY);
  const html = sessionStorage.getItem(HTML_KEY);
  if (cached.url !== url || cached.html !== html) cached = { url, html };
  return cached;
}

export const setStagePlatform = (platform: string) => localStorage.setItem(PLATFORM_KEY, platform);
export const getStagePlatform = () => localStorage.getItem(PLATFORM_KEY);
