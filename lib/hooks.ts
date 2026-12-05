"use client";

import { useEffect, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** 服务端渲染和水合阶段为 false，之后为 true（只能在浏览器里确定的内容等到这之后再显示） */
export const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

/** 当前锁住页面滚动的弹层数，以及第一个锁之前的 overflow */
let lockCount = 0;
let overflowBeforeLock = "";

/**
 * 挂载期间锁住页面滚动（弹层、全屏菜单用）。
 * 多个弹层同时打开时计数，最后一个关闭时才恢复原值（不会被先关的弹层提前解锁）
 */
export function useLockBodyScroll() {
  useEffect(() => {
    if (lockCount++ === 0) {
      overflowBeforeLock = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (--lockCount === 0) document.body.style.overflow = overflowBeforeLock;
    };
  }, []);
}
