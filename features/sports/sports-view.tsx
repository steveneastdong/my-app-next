"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { setTabbarVisible } from "@/features/shell/core/tabbar-visibility";
import { useSession } from "@/lib/session";
import { getMatchStatistical } from "./core/api";
import { Champion } from "./list/champion";
import { PlayType } from "@/domain/sports/constants";
import { FilterBar } from "./nav/filter-bar";
import { HotMatch } from "./hot/hot-match";
import { LeagueFilter } from "./nav/league-filter";
import { MatchList, MatchSkeleton } from "./list/match-list";
import { NavBar } from "./nav/nav-bar";
import { usePolling } from "@/lib/use-polling";
import type { SportsInitial } from "./core/server";
import { queryKey } from "./core/shared";
import { SportsStoreProvider, useSports } from "./core/store";
import type { SportsLanguage } from "@/domain/sports/types";
import "./styles/sports-list.scss";
import "./styles/nav-bar.scss";
import "./styles/lists.scss";
import "./styles/item-header.scss";
import "./styles/item-content.scss";

/** 赛事统计每 10 秒刷新一次（后台时暂停）；体育维护时跳回游戏大厅并提示，对应 h5 context/SportsProvider */
function StatisticsPoller() {
  const router = useRouter();
  const setStatistics = useSports((s) => s.setStatistics);
  const refetchSeq = useSports((s) => s.refetchSeq);
  const hasInitial = useRef(useSports((s) => !!s.statistics));
  const { isLogin } = useSession();

  const load = useCallback(async () => {
    const res = await getMatchStatistical();
    if (res.code === 27) router.replace("/games?showMaintenance=true");
    else if (res.code === 0 && res.data) setStatistics(res.data);
    else return false;
    return true;
  }, [router, setStatistics]);
  const runNow = usePolling(load, 10_000, { refetchSignal: refetchSeq });

  // 服务端给的是未登录视角的数据，已登录或服务端没取到时进页面先刷新一次
  useEffect(() => {
    if (isLogin || !hasInitial.current) void runNow();
  }, [isLogin, runNow]);

  return null;
}

/** 向下滚动隐藏底部导航，向上滚动显示，对应 h5 pages/sports/index.tsx */
function useTabbarAutoHide() {
  const lastY = useRef(0);
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 15 || y <= 0 || y >= max) return;
      if (y > lastY.current) setTabbarVisible(false);
      else if (y < lastY.current) setTabbarVisible(true);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      setTabbarVisible(true);
    };
  }, []);
}

/** 冠军分类显示冠军盘列表，其余显示赛事列表，对应 h5 components/index.tsx 的 RenderList */
function RenderList() {
  const type = useSports((s) => s.query.type);
  return type === PlayType.Outright ? <Champion /> : <MatchList />;
}

function SportsBody({ initial }: { initial: SportsInitial }) {
  useTabbarAutoHide();
  return (
    <>
      <StatisticsPoller />
      <HotMatch initial={initial.hot} />
      <div className="inner">
        {/* h5 里这是行内样式，不经过 px 换算，就是真实的 72 像素（不随屏幕缩放），照搬 */}
        <div className="fixed-header" style={{ marginTop: "-72px" }}>
          <NavBar />
          <FilterBar />
        </div>
        <RenderList />
      </div>
      <LeagueFilter />
    </>
  );
}

/** 体育列表页主体，对应 h5 pages/sports/SportsList */
export function SportsView({ initial, language }: { initial: SportsInitial; language: SportsLanguage | null }) {
  return (
    <SportsStoreProvider
      init={{
        query: initial.query,
        statistics: initial.statistics,
        matchData: {
          // 服务端没取到第一页时 key 为空，列表会在浏览器里加载
          key: initial.firstPage ? queryKey(initial.query) : "",
          pages: new Map(initial.firstPage ? [[1, initial.firstPage]] : []),
          totalPage: initial.firstPage?.totalPage ?? 0,
        },
        language,
      }}
    >
      <SportsBody initial={initial} />
    </SportsStoreProvider>
  );
}

/** 首屏数据到达前的占位（与列表加载中的骨架一致） */
export function SportsFallback() {
  return (
    <div className="inner">
      <MatchSkeleton />
    </div>
  );
}
