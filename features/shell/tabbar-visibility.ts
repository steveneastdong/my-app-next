"use client";

import { useSyncExternalStore } from "react";

/**
 * 底部导航的显示 / 隐藏，对应 h5 stores/sports 的 scrollDirection：
 * 体育页向下滚动时隐藏，向上滚动时显示；点击任一导航项后恢复显示。
 */
let visible = true;
const listeners = new Set<() => void>();

export function setTabbarVisible(next: boolean) {
  if (visible === next) return;
  visible = next;
  listeners.forEach((cb) => cb());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const useTabbarVisible = () => useSyncExternalStore(subscribe, () => visible, () => true);
