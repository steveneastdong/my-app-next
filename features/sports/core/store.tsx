"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import { DEFAULT_QUERY } from "./constants";
import { pickSportId } from "./shared";
import type { MatchListPage, MatchQuery, SportsLanguage, Statistics } from "@/domain/sports/types";

/** 已加载的赛事分页；key 是这些数据对应的查询条件（与当前条件不同时表示正在加载） */
export type MatchData = { key: string; pages: Map<number, MatchListPage>; totalPage: number };

/**
 * 体育列表的状态，对应 h5 stores/sports。
 * h5 用的是模块级的全局 store；服务端渲染时全局 store 会在不同请求间串数据，
 * 这里改成每个页面实例创建一份，用服务端取到的首屏数据初始化。
 */
export interface SportsState {
  query: MatchQuery;
  matchData: MatchData;
  statistics: Statistics | null;
  /** 是否全部展开 */
  showAll: boolean;
  /** 关注等操作后递增，触发统计、列表、热门赛事立即刷新 */
  refetchSeq: number;
  /** 当前筛选条件下的联赛总数 */
  leaguesTotal: number;
  /** 联赛筛选弹窗是否打开 */
  leagueFilterOpen: boolean;
  language: SportsLanguage | null;
}

export interface SportsActions {
  /** 切换大分类：运动按统计选有赛事的，清空日期和联赛 */
  selectType: (type: number) => void;
  /** 切换运动，清空日期和联赛 */
  selectSport: (sportId: number) => void;
  /** 选择“虚拟体育 / 电竞”这类合并项：同时查多个运动 */
  selectSportGroup: (sportIds: number[]) => void;
  /** 按日期筛选（null 为全部），清空联赛 */
  setDateRange: (beginTime: number | null, endTime: number | null) => void;
  setLeagueIds: (leagueIds: number[]) => void;
  setOrderBy: (orderBy: 0 | 1) => void;
  setMatchData: (update: (prev: MatchData) => MatchData) => void;
  /** 更新统计；当前运动在该分类下已经没有赛事时，顺便切到排序最靠前的有赛事的运动 */
  setStatistics: (s: Statistics) => void;
  toggleShowAll: () => void;
  refetchNow: () => void;
  setLeaguesTotal: (n: number) => void;
  setLeagueFilterOpen: (open: boolean) => void;
}

export type SportsStore = SportsState & SportsActions;

/** 换分类、换运动时一并清空的筛选 */
const RESET_FILTERS = { beginTime: null, endTime: null, leagueIds: [] } satisfies Partial<MatchQuery>;

export function createSportsStore(init: Partial<SportsState>) {
  return createStore<SportsStore>()((set) => {
    const patchQuery = (patch: Partial<MatchQuery>) => set((s) => ({ query: { ...s.query, ...patch } }));

    return {
      query: DEFAULT_QUERY,
      matchData: { key: "", pages: new Map(), totalPage: 0 },
      statistics: null,
      showAll: true,
      refetchSeq: 0,
      leaguesTotal: 0,
      leagueFilterOpen: false,
      language: null,
      ...init,

      selectType: (type) =>
        set((s) => {
          const first = s.statistics?.sl.find((el) => el.ty === type)?.ssl[0]?.sid || 1;
          return { query: { ...s.query, ...RESET_FILTERS, type, sportId: pickSportId(s.statistics, type, first), leagueId: null } };
        }),
      selectSport: (sportId) => patchQuery({ ...RESET_FILTERS, sportId, sportIds: [] }),
      selectSportGroup: (sportIds) => patchQuery({ ...RESET_FILTERS, sportId: null, sportIds }),
      setDateRange: (beginTime, endTime) => patchQuery({ beginTime, endTime, leagueIds: [] }),
      setLeagueIds: (leagueIds) => patchQuery({ leagueIds }),
      setOrderBy: (orderBy) => patchQuery({ orderBy }),
      setMatchData: (update) => set((s) => ({ matchData: update(s.matchData) })),
      setStatistics: (statistics) =>
        set((s) => {
          const { sportId, type } = s.query;
          const next = sportId ? pickSportId(statistics, type, sportId) : sportId;
          return next === sportId ? { statistics } : { statistics, query: { ...s.query, ...RESET_FILTERS, sportId: next, sportIds: [] } };
        }),
      toggleShowAll: () => set((s) => ({ showAll: !s.showAll })),
      refetchNow: () => set((s) => ({ refetchSeq: s.refetchSeq + 1 })),
      setLeaguesTotal: (leaguesTotal) => set({ leaguesTotal }),
      setLeagueFilterOpen: (leagueFilterOpen) => set({ leagueFilterOpen }),
    };
  });
}

const SportsContext = createContext<StoreApi<SportsStore> | null>(null);

export function SportsStoreProvider({ init, children }: { init: Partial<SportsState>; children: ReactNode }) {
  const [store] = useState(() => createSportsStore(init));
  return <SportsContext value={store}>{children}</SportsContext>;
}

export function useSports<T>(selector: (s: SportsStore) => T): T {
  const store = use(SportsContext);
  if (!store) throw new Error("useSports 必须在 SportsStoreProvider 内使用");
  return useStore(store, selector);
}
