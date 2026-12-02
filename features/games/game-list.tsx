"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { alertModal } from "@/features/shell/modal";
import { fileUrl } from "@/lib/h5/files";
import { getGameList } from "./api";
import { ListHeader } from "./list-header";
import { Pinned } from "./pinned";
import type { GameItem } from "./types";
import { useGameEntry } from "./use-game-entry";
import { useGameQuery, useListKeywords } from "./use-game-query";
import styles from "./game-list.module.scss";

const PAGE_SIZE = 16;

type ListState = { key: string; list: GameItem[]; page: number; noMore: boolean; loading: boolean };

const emptyState = (key: string): ListState => ({ key, list: [], page: 0, noMore: false, loading: false });

/**
 * 某厂商的游戏列表：搜索 + 滚动加载，对应 h5 pages/game/List。
 * initial 是服务端取好的第一页（无搜索词），首屏直接渲染；搜索和后续分页在浏览器里请求。
 */
export function GameList({
  initial,
  initialHot,
}: {
  initial: { list: GameItem[]; noMore: boolean } | null;
  initialHot: GameItem[] | null;
}) {
  const { category, supplier, currentSupplier } = useGameQuery();
  const { keywords, setKeywords } = useListKeywords();
  const { doGameEntry } = useGameEntry();
  const sentinel = useRef<HTMLDivElement>(null);

  // 条件变化（搜索）时重新从第一页加载；服务端数据对应“无搜索词”的第一页
  const baseKey = `${category}|${supplier}|`;
  const queryKey = `${baseKey}${keywords.trim()}`;
  const [state, setState] = useState<ListState>(() =>
    initial ? { key: baseKey, list: initial.list, page: 1, noMore: initial.noMore, loading: false } : emptyState(baseKey),
  );
  const current = state.key === queryKey ? state : emptyState(queryKey);
  const controller = useRef<AbortController | null>(null);

  const loadPage = useCallback(
    (page: number) => {
      if (!category || !supplier) return;
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;

      getGameList(
        { gameType: category, platform: supplier.split("/")[1], page, size: PAGE_SIZE, vnName: keywords.trim() || undefined },
        ctrl.signal,
      )
        .then((res) => {
          const data = res.data;
          const noMore = data?.currPageNum === data?.totalPage || !data?.list?.length;
          setState((s) => ({
            key: queryKey,
            list: page === 1 || s.key !== queryKey ? (data?.list ?? []) : [...s.list, ...(data?.list ?? [])],
            page,
            noMore,
            loading: false,
          }));
        })
        .catch((err) => {
          if ((err as Error)?.name === "AbortError") return;
          setState((s) => ({ ...s, loading: false, noMore: true }));
        });
    },
    [category, supplier, keywords, queryKey],
  );

  // 当前条件还没有数据（搜索词变化，或服务端取数失败）时加载第一页
  const needFirstPage = current.page === 0;
  useEffect(() => {
    if (!needFirstPage) return;
    loadPage(1);
    return () => controller.current?.abort();
  }, [needFirstPage, loadPage]);

  // 滚到底部时加载下一页
  useEffect(() => {
    const el = sentinel.current;
    if (!el || current.noMore || current.loading || current.page === 0) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return;
      setState((s) => ({ ...s, loading: true }));
      loadPage(current.page + 1);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [current.noMore, current.loading, current.page, loadPage]);

  const handleClick = async (item: GameItem) => {
    const result = await doGameEntry({ item, parent: currentSupplier });
    if (result instanceof Error) void alertModal(result.message, { autoClose: 4000, closeOnMaskClick: true });
  };

  return (
    <div className={styles.wrapper}>
      <ListHeader keywords={keywords} onKeywordsChange={setKeywords} />
      <Pinned initialList={initialHot} />
      <div className={styles.list}>
        {current.list.map((el) => (
          <div key={el.gameCode} className={styles.item} onClick={() => handleClick(el)}>
            <div>
              <div className={styles.thumb}>
                <img src={fileUrl(el.imgUrl)} alt="" loading="lazy" />
              </div>
              <div className={styles.name}>{el.vnName ? el.vnName : el.enName}</div>
            </div>
          </div>
        ))}
      </div>
      <div ref={sentinel} className={styles.sentinel} />
    </div>
  );
}
