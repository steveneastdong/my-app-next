"use client";

import { useCallback, useEffect, useRef } from "react";

/** 失败后最长的重试间隔 */
const MAX_BACKOFF = 60_000;

/**
 * 定时轮询，列表、热门赛事、统计共用：
 * - 页面在后台或 enabled 为 false 时暂停；恢复时距上次请求已超过间隔就立刻补一次，否则补足剩余时间
 * - 上一次还没返回时不发下一次
 * - task 返回 false（或抛错）算失败，间隔翻倍直到 60 秒，成功后恢复正常间隔
 * 首次在 interval 之后执行（首屏一般已有服务端数据）；需要立即刷新时调用返回的 runNow。
 * resetKey 变化时重新计时（比如切换查询条件后刚加载过，不必马上再刷）。
 * refetchSignal 变化（非 0）时稍等 300 毫秒立即刷新一次，用于关注等操作后（给后端留出处理时间，与 h5 一致）
 */
export function usePolling(
  task: () => Promise<boolean>,
  interval: number,
  { enabled = true, resetKey = "", refetchSignal = 0 }: { enabled?: boolean; resetKey?: string; refetchSignal?: number } = {},
) {
  const taskRef = useRef(task);
  useEffect(() => {
    taskRef.current = task;
  }, [task]);

  const state = useRef({ last: 0, failures: 0, running: false });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const schedule = useRef<() => void>(() => {});

  const runNow = useCallback(async () => {
    const s = state.current;
    if (s.running) return;
    s.running = true;
    let ok = false;
    try {
      ok = await taskRef.current();
    } catch {
      ok = false;
    }
    s.running = false;
    s.last = Date.now();
    s.failures = ok ? 0 : s.failures + 1;
    schedule.current();
  }, []);

  useEffect(() => {
    state.current.last = Date.now();
    state.current.failures = 0;
    schedule.current();
  }, [resetKey]);

  useEffect(() => {
    const s = state.current;
    schedule.current = () => {
      clearTimeout(timer.current);
      if (!enabled || document.visibilityState !== "visible") return;
      const gap = s.failures ? Math.min(interval * 2 ** s.failures, MAX_BACKOFF) : interval;
      timer.current = setTimeout(() => void runNow(), Math.max(0, s.last + gap - Date.now()));
    };
    schedule.current();
    const onVisibility = () => schedule.current();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisibility);
      schedule.current = () => {};
    };
  }, [enabled, interval, runNow]);

  useEffect(() => {
    if (!refetchSignal) return;
    const t = setTimeout(() => void runNow(), 300);
    return () => clearTimeout(t);
  }, [refetchSignal, runNow]);

  return runNow;
}
