"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { alertModal } from "@/features/shell/modal";
import { fileUrl } from "@/lib/h5/files";
import { getGameList } from "./api";
import { ListHeader } from "./list-header";
import { Pinned } from "./pinned";
import type { GameItem } from "./types";
import { useGameEntry } from "./use-game-entry";
import { useGameQuery } from "./use-game-query";
import styles from "./game-list.module.scss";

const PAGE_SIZE = 16;

type ListState = { key: string; list: GameItem[]; page: number; noMore: boolean; loading: boolean };

/** 某厂商的游戏列表：搜索 + 滚动加载，对应 h5 pages/game/List */
export function GameList() {
  const { category, supplier, currentSupplier } = useGameQuery();
  const { doGameEntry } = useGameEntry();
  const [keywords, setKeywords] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);

  // 条件变化（切换厂商或搜索）时重新从第一页加载
  const queryKey = `${category}|${supplier}|${keywords.trim()}`;
  const [state, setState] = useState<ListState>({ key: queryKey, list: [], page: 0, noMore: false, loading: false });
  const current = state.key === queryKey ? state : { key: queryKey, list: [], page: 0, noMore: false, loading: false };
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

  // 第一页（加载中无需标记：page 为 0 时不会触发加载下一页）
  useEffect(() => {
    loadPage(1);
    return () => controller.current?.abort();
  }, [loadPage]);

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
      <Pinned />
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
