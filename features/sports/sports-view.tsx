"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { setTabbarVisible } from "@/features/shell/tabbar-visibility";
import { useSession } from "@/lib/h5/session";
import { getMatchStatistical } from "./api";
import { Champion } from "./champion";
import { FilterBar } from "./filter-bar";
import { HotMatch } from "./hot-match";
import { LeagueFilter } from "./league-filter";
import { MatchList } from "./match-list";
import { NavBar } from "./nav-bar";
import type { SportsInitial } from "./server";
import { SportsStoreProvider, useSports } from "./store";
import type { SportsLanguage } from "./types";
import "./styles/sports-list.scss";
import "./styles/nav-bar.scss";
import "./styles/lists.scss";
import "./styles/item-header.scss";
import "./styles/item-content.scss";

/** 赛事统计每 10 秒刷新一次；体育维护时跳回游戏大厅并提示，对应 h5 context/SportsProvider */
function StatisticsPoller() {
  const router = useRouter();
  const setStatistics = useSports((s) => s.setStatistics);
  const refetchSeq = useSports((s) => s.refetchSeq);
  const hasInitial = useRef(useSports((s) => !!s.statistics));
  const { isLogin } = useSession();

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getMatchStatistical()
        .then((res) => {
          if (cancelled) return;
          if (res.code === 27) router.replace("/games?showMaintenance=true");
          else if (res.code === 0 && res.data) setStatistics(res.data);
        })
        .catch(() => {});
    // 关注等操作后稍等一下再刷新，给后端留出处理时间（与 h5 一致）；
    // 服务端给的是未登录视角的数据，已登录或服务端没取到时进页面先刷新一次
    const needNow = isLogin || !hasInitial.current;
    const first = setTimeout(load, refetchSeq ? 300 : needNow ? 0 : 10_000);
    const timer = setInterval(load, 10_000);
    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refetchSeq, router, setStatistics, isLogin]);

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

/** 冠军（type 7）显示冠军盘列表，其余显示赛事列表，对应 h5 components/index.tsx 的 RenderList */
function RenderList({ initial }: { initial: SportsInitial }) {
  const type = useSports((s) => s.query.type);
  return type === 7 ? <Champion /> : <MatchList initialPage={initial.firstPage} initialQuery={initial.query} />;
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
        <RenderList initial={initial} />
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
        lists: initial.firstPage?.list.map((el) => ({ ...el, page: 1 })) ?? [],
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
      <div style={{ width: "100%", padding: "0 10px" }}>
        {Array.from({ length: 15 }, (_, i) => (
          <div key={i} className="sports-skeleton-bar" />
        ))}
      </div>
    </div>
  );
}
