"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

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

/**
 * 服务端首屏数据的浏览器兜底：initial 有值时直接用（服务端数据随路由一起更新）；
 * 为 null（服务端取数失败）时按 key 在浏览器里请求一次。key 为 null 时不请求。
 * fetcher 自己处理失败（需要兜底值时在里面 catch），这里忽略 reject。
 */
export function useFallbackData<T>(
  initial: T | null,
  key: string | null,
  fetcher: (key: string, signal: AbortSignal) => Promise<T>,
): T | null {
  const [fetched, setFetched] = useState<{ key: string; data: T } | null>(null);
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const missing = initial === null && key !== null && fetched?.key !== key;
  useEffect(() => {
    if (!missing || key === null) return;
    const ctrl = new AbortController();
    fetcherRef.current(key, ctrl.signal).then(
      (data) => !ctrl.signal.aborted && setFetched({ key, data }),
      () => {},
    );
    return () => ctrl.abort();
  }, [missing, key]);

  if (initial !== null) return initial;
  return fetched?.key === key ? fetched.data : null;
}

/** 防抖后的值：value 停止变化 delay 毫秒后才更新（搜索框输入用，避免每敲一个字就请求一次） */
export function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
