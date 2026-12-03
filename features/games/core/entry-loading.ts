"use client";

import { create } from "zustand";

/** 正在请求进入游戏的地址：全局只允许一个，并显示全屏加载（GameProvider 里渲染，play/use-game-entry 里设置） */
export const useGameEntryLoading = create<boolean>(() => false);
