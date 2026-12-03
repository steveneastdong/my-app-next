"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Page } from "../core/shared";

type State<T> = Page<T> & { key: string; page: number; loading: boolean };

const emptyState = <T>(key: string): State<T> => ({ key, list: [], noMore: false, page: 0, loading: true });

/**
 * 按条件分页加载 + 滚到底部（sentinel 进入视口）时加载下一页。
 * key 代表查询条件，变化时从第一页重新加载；seed 是服务端取好的某个条件下的第一页，条件相同时直接使用。
 */
export function usePagedList<T>({
  key,
  seed,
  fetchPage,
  sentinel,
}: {
  key: string;
  seed: { key: string; page: Page<T> } | null;
  fetchPage: (page: number, signal: AbortSignal) => Promise<Page<T>>;
  sentinel: RefObject<HTMLElement | null>;
}) {
  const [state, setState] = useState<State<T> | null>(null);
  const current: State<T> =
    state?.key === key
      ? state
      : seed?.key === key
        ? { key, ...seed.page, page: 1, loading: false }
        : emptyState(key);

  const fetchRef = useRef(fetchPage);
  useEffect(() => {
    fetchRef.current = fetchPage;
  });

  const controller = useRef<AbortController | null>(null);

  /** 在 base 的基础上请求下一页，结果到达后写入（同一时间只保留最后一个请求） */
  const request = useCallback((base: State<T>) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const page = base.page + 1;
    fetchRef.current(page, ctrl.signal).then(
      (res) => {
        if (ctrl.signal.aborted) return;
        setState({ key: base.key, list: page === 1 ? res.list : [...base.list, ...res.list], noMore: res.noMore, page, loading: false });
      },
      () => {
        if (!ctrl.signal.aborted) setState({ ...base, loading: false, noMore: true });
      },
    );
  }, []);

  // 当前条件还没有数据（条件变化，或服务端取数失败）时加载第一页
  const needFirstPage = current.page === 0;
  useEffect(() => {
    if (!needFirstPage) return;
    // 空状态本身就是加载中，不需要先改状态
    request(emptyState(key));
    return () => controller.current?.abort();
  }, [needFirstPage, key, request]);

  // 可以加载更多时观察 sentinel；每加载完一页重新观察一次，内容不满一屏时会继续加载
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  });
  const canLoadMore = !current.loading && !current.noMore && current.page > 0;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !canLoadMore) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return;
      const base = currentRef.current;
      setState({ ...base, loading: true });
      request(base);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [canLoadMore, current.page, sentinel, request]);

  return { list: current.list, loading: current.loading };
}
