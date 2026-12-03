"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import backTopSvg from "@/assets/h5/common/svg/backTop.svg";
import emptySvg from "@/assets/h5/common/svg/empty.svg";
import { useSession } from "@/lib/h5/session";
import { getMatchList, oddsType } from "./api";
import { ItemContent, ItemHeader } from "./match-item";
import { useSports } from "./store";
import type { MatchItem, MatchListPage, MatchQuery } from "./types";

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
 * 分页加载赛事并定时刷新（滚球、串关 5 秒，其余 10 秒，只刷新屏幕上能看到的页和最后一页），
 * 对应 h5 Lists/useMatchListApi
 */
function useMatchPages(initialPage: MatchListPage | null, initialQuery: MatchQuery) {
  const query = useSports((s) => s.query);
  const refetchSeq = useSports((s) => s.refetchSeq);
  const updateMatchList = useSports((s) => s.updateMatchList);
  const { isLogin } = useSession();
  const key = JSON.stringify(query);

  const [data, setData] = useState(() => ({
    key: initialPage ? JSON.stringify(initialQuery) : "",
    pages: new Map<number, MatchListPage>(initialPage ? [[1, initialPage]] : []),
    totalPage: initialPage?.totalPage ?? 0,
  }));
  const [loadingMore, setLoadingMore] = useState(false);
  const loading = data.key !== key;
  const lastPage = loading ? 0 : Math.max(0, ...data.pages.keys());

  // 最新的查询条件，供异步回调判断结果是否已过期
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);

  const fetchPages = useCallback(
    async (pageNos: number[]) => {
      const forKey = JSON.stringify(query);
      const results = await Promise.all(
        pageNos.map((page) =>
          getMatchList({ ...query, page })
            .then((res) => (res.code === 0 && res.data ? res.data : null))
            .catch(() => null),
        ),
      );
      if (latestKey.current !== forKey) return;
      setData((prev) => {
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
    },
    [query],
  );

  // 合并后的列表写入 store（同时保留上一次的列表用于赔率涨跌对比）
  const firstSync = useRef(true);
  useEffect(() => {
    if (firstSync.current) {
      firstSync.current = false;
      return;
    }
    updateMatchList(flatten(data.pages));
  }, [data, updateMatchList]);

  // 查询条件变化：重新加载第一页。首屏用服务端数据；已登录（有关注状态）或赔率格式不同于默认时立即刷新一次
  const dataKey = data.key;
  useEffect(() => {
    if (dataKey === key && !isLogin && oddsType() === 1) return;
    void fetchPages([1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, isLogin]);

  // 上一轮刷新还没回来时跳过这一轮，避免后台慢时请求越积越多
  const refreshing = useRef(false);
  const refetchVisible = useCallback(async () => {
    if (document.visibilityState !== "visible" || loading || refreshing.current) return;
    const visible = new Set<number>();
    document.querySelectorAll<HTMLElement>(".accordContainer[data-page]").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) visible.add(Number(el.dataset.page));
    });
    if (lastPage) visible.add(lastPage);
    refreshing.current = true;
    try {
      await fetchPages([...visible]);
    } finally {
      refreshing.current = false;
    }
  }, [fetchPages, loading, lastPage]);

  useEffect(() => {
    const timer = setInterval(() => void refetchVisible(), [1, 2].includes(query.type) ? 5000 : 10000);
    return () => clearInterval(timer);
  }, [refetchVisible, query.type]);

  // 关注 / 取消关注后立即刷新
  const refetchRef = useRef(refetchVisible);
  useEffect(() => {
    refetchRef.current = refetchVisible;
  }, [refetchVisible]);
  useEffect(() => {
    if (!refetchSeq) return;
    const t = setTimeout(() => void refetchRef.current(), 300);
    return () => clearTimeout(t);
  }, [refetchSeq]);

  const hasNextPage = !loading && lastPage < data.totalPage;
  const loadMore = useCallback(async () => {
    if (!hasNextPage || loadingMore) return;
    setLoadingMore(true);
    await fetchPages([lastPage + 1]);
    setLoadingMore(false);
  }, [hasNextPage, loadingMore, fetchPages, lastPage]);

  return { loading, hasNextPage, loadMore };
}

/**
 * 列表里的一行。定时刷新会拿到全新的数据对象，这里按序列化结果比较，
 * 数据没变的行直接跳过重新渲染，只有赔率、比分等变了的行才更新
 */
const MatchRow = memo(
  function MatchRow({ item, expanded, type, onToggle }: { item: Row; expanded: boolean; type: number; onToggle: (key: string) => void }) {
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
                  <ItemContent item={item} onDetail={toDetail} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
  (a, b) => a.item.sig === b.item.sig && a.expanded === b.expanded && a.type === b.type && a.onToggle === b.onToggle,
);

function Skeleton() {
  return (
    <div style={{ width: "100%", padding: "0 10px" }}>
      {Array.from({ length: 15 }, (_, i) => (
        <div key={i} className="sports-skeleton-bar" />
      ))}
    </div>
  );
}

/** 赛事列表，对应 h5 SportsList/components/Lists（h5 用 react-virtualized，这里用 content-visibility 减少屏幕外的渲染开销） */
export function MatchList({ initialPage, initialQuery }: { initialPage: MatchListPage | null; initialQuery: MatchQuery }) {
  const lists = useSports((s) => s.lists);
  const orderBy = useSports((s) => s.query.orderBy);
  const type = useSports((s) => s.query.type);
  const showAll = useSports((s) => s.showAll);
  const { loading, hasNextPage, loadMore } = useMatchPages(initialPage, initialQuery);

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

  if (loading) return <Skeleton />;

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
        <MatchRow key={item.id} item={item} expanded={isExpanded(item.itemKey)} type={type} onToggle={toggle} />
      ))}
      <div ref={sentinelRef} />
      <div className={`lists-container-nomore${hasNextPage ? "" : " is-show"}`}>Không còn thông tin nào khác</div>
      {showBackTop && <img className="back-top" src={backTopSvg.src} alt="" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />}
    </div>
  );
}
