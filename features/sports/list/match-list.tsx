"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import backTopSvg from "@/assets/h5/common/svg/backTop.svg";
import emptySvg from "@/assets/h5/common/svg/empty.svg";
import { useSession } from "@/lib/session";
import { getMatchList, oddsType } from "../core/api";
import { ItemContent, ItemHeader } from "./match-item";
import { PlayType } from "@/domain/sports/constants";
import { usePolling } from "@/lib/use-polling";
import { queryKey } from "../core/shared";
import { useSports } from "../core/store";
import type { MatchItem, MatchListPage } from "@/domain/sports/types";

/** sig：这一行数据的序列化结果，用来判断刷新后这一行有没有变化 */
type Row = MatchItem & { itemKey: string; isFirst: boolean; isLast: boolean; isSingle: boolean; sig: string };

/** 分组键：按时间排序时同联赛同开赛时间为一组，按联赛排序时同联赛为一组（都限定在同一页内） */
const groupKey = (item: MatchItem, orderBy: number) => (orderBy === 0 ? `${item.page}-${item.lg.id}-${item.bt}` : `${item.page}-${item.lg.id}`);

/** 去重、分组并标记每组的首尾，对应 h5 Lists 的 transformListsOriginal */
function buildRows(lists: MatchItem[], orderBy: number): Row[] {
  const seen = new Set<number>();
  const groups = new Map<string, MatchItem[]>();
  for (const item of lists) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const key = groupKey(item, orderBy);
    const g = groups.get(key);
    if (g) g.push(item);
    else groups.set(key, [item]);
  }
  const rows: Row[] = [];
  for (const [key, items] of groups) {
    items.forEach((item, i) => {
      const flags = { itemKey: key, isFirst: i === 0, isSingle: items.length === 1, isLast: i > 0 && i === items.length - 1 };
      rows.push({ ...item, ...flags, sig: JSON.stringify([item, flags]) });
    });
  }
  return rows;
}

const flatten = (pages: Map<number, MatchListPage>) =>
  [...pages.entries()].sort(([a], [b]) => a - b).flatMap(([page, data]) => data.list.map((el) => ({ ...el, page })));

/**
 * 分页加载赛事并定时刷新（滚球、串关 5 秒，其余 10 秒，只刷新屏幕上能看到的页），
 * 对应 h5 Lists/useMatchListApi。已加载的分页存在 store 里（首屏为服务端数据）
 */
function useMatchPages() {
  const query = useSports((s) => s.query);
  const data = useSports((s) => s.matchData);
  const setMatchData = useSports((s) => s.setMatchData);
  const refetchSeq = useSports((s) => s.refetchSeq);
  const { isLogin } = useSession();
  const key = queryKey(query);
  const loading = data.key !== key;
  const lastPage = loading ? 0 : Math.max(0, ...data.pages.keys());
  const [loadingMore, setLoadingMore] = useState(false);

  // 最新的查询条件，供异步回调判断结果是否已过期
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);

  // 每个查询条件一个 AbortController：条件一变，旧条件还没回来的请求直接取消，不再占用流量
  const abortRef = useRef<{ key: string; controller: AbortController } | null>(null);
  useEffect(() => () => abortRef.current?.controller.abort(), []);

  /** 请求若干页并合并进列表；返回 false 表示全部失败（供轮询退避用） */
  const fetchPages = useCallback(
    async (pageNos: number[]) => {
      const forKey = queryKey(query);
      // 条件变了，或控制器已被取消（组件卸载过）时换一个新的
      if (abortRef.current?.key !== forKey || abortRef.current.controller.signal.aborted) {
        abortRef.current?.controller.abort();
        abortRef.current = { key: forKey, controller: new AbortController() };
      }
      const { signal } = abortRef.current.controller;
      const results = await Promise.all(
        pageNos.map((page) =>
          getMatchList({ ...query, page }, signal)
            .then((res) => (res.code === 0 && res.data ? res.data : null))
            .catch(() => null),
        ),
      );
      // 条件已经变了或请求被取消，这批结果作废（不算失败）
      if (latestKey.current !== forKey || signal.aborted) return true;
      setMatchData((prev) => {
        const fresh = prev.key !== forKey;
        // 首次加载失败也要结束骨架屏（按空列表显示）
        if (!fresh && !results.some(Boolean)) return prev;
        const pages = new Map(fresh ? [] : prev.pages);
        let totalPage = fresh ? 0 : prev.totalPage;
        results.forEach((res, i) => {
          if (!res) return;
          pages.set(pageNos[i], res);
          totalPage = res.totalPage;
        });
        return { key: forKey, pages, totalPage };
      });
      return results.some(Boolean);
    },
    [query, setMatchData],
  );

  // 当前条件还没有数据（切换了条件，或服务端没取到）时加载第一页
  useEffect(() => {
    if (loading) void fetchPages([1]);
  }, [loading, key, fetchPages]);

  /**
   * 定时刷新：只刷新屏幕上看得到的页（h5 还会固定刷新最后一页，用来更新总页数；
   * 总页数在加载下一页时自然会拿到，这里省掉）。列表是空的就刷新第一页，等新赛事出现
   */
  const refetchVisible = useCallback(async () => {
    if (loading) return true;
    const rows = document.querySelectorAll<HTMLElement>(".accordContainer[data-page]");
    const visible = new Set<number>();
    rows.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) visible.add(Number(el.dataset.page));
    });
    if (rows.length === 0) visible.add(1);
    if (visible.size === 0) return true;
    return fetchPages([...visible]);
  }, [loading, fetchPages]);

  // 滚球、串关 5 秒，其余 10 秒；后台暂停、回前台补刷、失败退避、防重叠、关注后刷新见 usePolling
  const fast = query.type === PlayType.Live || query.type === PlayType.Parlay;
  const refetchNow = usePolling(refetchVisible, fast ? 5000 : 10000, { enabled: !loading, resetKey: key, refetchSignal: refetchSeq });

  // 服务端首屏是未登录、默认赔率格式的数据：已登录（有关注状态）或赔率格式不同时刷新一次
  useEffect(() => {
    if (isLogin || oddsType() !== 1) void refetchNow();
  }, [isLogin, refetchNow]);

  const hasNextPage = !loading && lastPage < data.totalPage;
  const loadMore = useCallback(async () => {
    if (!hasNextPage || loadingMore) return;
    setLoadingMore(true);
    await fetchPages([lastPage + 1]);
    setLoadingMore(false);
  }, [hasNextPage, loadingMore, fetchPages, lastPage]);

  const lists = useMemo(() => flatten(data.pages), [data.pages]);
  return { lists, loading, hasNextPage, loadMore };
}

/**
 * 列表里的一行。定时刷新会拿到全新的数据对象，这里按序列化结果比较，
 * 数据没变的行直接跳过重新渲染，只有赔率、比分等变了的行才更新
 */
const MatchRow = memo(
  function MatchRow({
    item,
    expanded,
    type,
    sportId,
    onToggle,
  }: {
    item: Row;
    expanded: boolean;
    type: number;
    sportId: number | null;
    onToggle: (key: string) => void;
  }) {
    const router = useRouter();
    const toDetail = () => router.push(`/sport-detail/${item.id}?type=${type}`);
    return (
      <div
        data-page={item.page}
        className={`row accordContainer${item.isSingle ? " is-single" : ""}${item.isFirst ? " is-first" : ""}${item.isLast ? " is-last" : ""}${expanded ? " is-expanded" : ""}`}
      >
        <div className="row-item-wrap">
          <div className={expanded ? "content-wrap-container expanded" : "content-wrap-container"}>
            {item.isFirst && (
              <div className={`accord-header accord-header-${item.page}`} onClick={() => onToggle(item.itemKey)}>
                <ItemHeader item={item} expanded={expanded} />
              </div>
            )}
            {expanded && (
              <div className="content-wrap" onClick={toDetail}>
                <div className="content">
                  <ItemContent item={item} type={type} sportId={sportId} onDetail={toDetail} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
  (a, b) => a.item.sig === b.item.sig && a.expanded === b.expanded && a.type === b.type && a.sportId === b.sportId && a.onToggle === b.onToggle,
);

/** 列表加载中的骨架（首屏数据到达前也用它） */
export function MatchSkeleton() {
  return (
    <div style={{ width: "100%", padding: "0 10px" }}>
      {Array.from({ length: 15 }, (_, i) => (
        <div key={i} className="sports-skeleton-bar" />
      ))}
    </div>
  );
}

/** 赛事列表，对应 h5 SportsList/components/Lists（h5 用 react-virtualized，这里用 content-visibility 减少屏幕外的渲染开销） */
export function MatchList() {
  const orderBy = useSports((s) => s.query.orderBy);
  const type = useSports((s) => s.query.type);
  const sportId = useSports((s) => s.query.sportId);
  const showAll = useSports((s) => s.showAll);
  const { lists, loading, hasNextPage, loadMore } = useMatchPages();

  const rows = useMemo(() => buildRows(lists, orderBy), [lists, orderBy]);

  // 各组的展开状态：默认跟随“全部展开”，切换全部展开或排序方式时重置
  const resetKey = `${showAll}-${orderBy}`;
  const [expandedMap, setExpandedMap] = useState({ resetKey, map: new Map<string, boolean>() });
  const map = expandedMap.resetKey === resetKey ? expandedMap.map : new Map<string, boolean>();
  const isExpanded = (key: string) => map.get(key) ?? showAll;
  // 引用保持稳定（只在 resetKey、showAll 变化时更新），行组件的缓存才不会因为它失效
  const toggle = useCallback(
    (key: string) =>
      setExpandedMap((prev) => {
        const next = new Map(prev.resetKey === resetKey ? prev.map : []);
        next.set(key, !(next.get(key) ?? showAll));
        return { resetKey, map: next };
      }),
    [resetKey, showAll],
  );

  // 回到顶部按钮
  const [showBackTop, setShowBackTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowBackTop(document.documentElement.scrollTop - document.documentElement.clientHeight > 200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // 滚动到底部附近时加载下一页
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMore(), { rootMargin: "800px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, loadMore, rows.length]);

  if (loading) return <MatchSkeleton />;

  if (rows.length === 0) {
    return (
      <div className="no-data">
        <img className="empty-icon" src={emptySvg.src} alt="" />
        <p className="empty-txt">Hiện không có trận đấu nào, vui lòng truy cập các sự kiện thể thao khác và quay trở lại sau.</p>
      </div>
    );
  }

  return (
    <div className="lists-container-wrap">
      {rows.map((item) => (
        <MatchRow key={item.id} item={item} expanded={isExpanded(item.itemKey)} type={type} sportId={sportId} onToggle={toggle} />
      ))}
      <div ref={sentinelRef} />
      <div className={`lists-container-nomore${hasNextPage ? "" : " is-show"}`}>Không còn thông tin nào khác</div>
      {showBackTop && <img className="back-top" src={backTopSvg.src} alt="" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />}
    </div>
  );
}
