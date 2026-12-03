"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import { DEFAULT_QUERY } from "./constants";
import type { MatchItem, MatchQuery, SportsLanguage, Statistics } from "./types";

/**
 * 体育列表的状态，对应 h5 stores/sports。
 * h5 用的是模块级的全局 store；服务端渲染时全局 store 会在不同请求间串数据，
 * 这里改成每个页面实例创建一份，用服务端取到的首屏数据初始化。
 */
export interface SportsState {
  query: MatchQuery;
  /** 当前列表（所有已加载页合并后） */
  lists: MatchItem[];
  /** 上一次的列表，用来对比赔率涨跌，3 秒后清空 */
  prevLists: MatchItem[];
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
  updateQuery: (patch: Partial<MatchQuery>) => void;
  updateMatchList: (list: MatchItem[]) => void;
  setStatistics: (s: Statistics) => void;
  toggleShowAll: () => void;
  refetchNow: () => void;
  setLeaguesTotal: (n: number) => void;
  setLeagueFilterOpen: (open: boolean) => void;
}

export type SportsStore = SportsState & SportsActions;


function createSportsStore(init: Partial<SportsState>) {
  let clearTimer: ReturnType<typeof setTimeout> | undefined;
  return createStore<SportsStore>()((set) => ({
    query: DEFAULT_QUERY,
    lists: [],
    prevLists: [],
    statistics: null,
    showAll: true,
    refetchSeq: 0,
    leaguesTotal: 0,
    leagueFilterOpen: false,
    language: null,
    ...init,

    updateQuery: (patch) => set((s) => ({ query: { ...s.query, ...patch } })),
    updateMatchList: (list) => {
      clearTimeout(clearTimer);
      clearTimer = setTimeout(() => set({ prevLists: [] }), 3000);
      set((s) => ({ lists: list, prevLists: s.lists }));
    },
    setStatistics: (statistics) => set({ statistics }),
    toggleShowAll: () => set((s) => ({ showAll: !s.showAll })),
    refetchNow: () => set((s) => ({ refetchSeq: s.refetchSeq + 1 })),
    setLeaguesTotal: (leaguesTotal) => set({ leaguesTotal }),
    setLeagueFilterOpen: (leagueFilterOpen) => set({ leagueFilterOpen }),
  }));
}

const SportsContext = createContext<StoreApi<SportsStore> | null>(null);

export function SportsStoreProvider({ init, children }: { init: Partial<SportsState>; children: ReactNode }) {
  const [store] = useState(() => createSportsStore(init));
  return <SportsContext.Provider value={store}>{children}</SportsContext.Provider>;
}

export function useSports<T>(selector: (s: SportsStore) => T): T {
  const store = useContext(SportsContext);
  if (!store) throw new Error("useSports 必须在 SportsStoreProvider 内使用");
  return useStore(store, selector);
}

/** 取 store 本身（在事件回调里读最新状态用） */
export function useSportsApi() {
  const store = useContext(SportsContext);
  if (!store) throw new Error("useSportsApi 必须在 SportsStoreProvider 内使用");
  return store;
}
