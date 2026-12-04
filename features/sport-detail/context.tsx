"use client";

import { createContext, useContext, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import type { SportsLanguage } from "@/features/sports/core/types";
import type { MatchDetail } from "./types";

export type MenuKey = "bet" | "chat";

export interface DetailContextValue {
  data: MatchDetail;
  language: SportsLanguage | null;
  /** 从哪个列表分类进来（URL 的 type），返回和同联赛列表用 */
  type: number;
  /** 赛前引导视频 */
  liveGuideVideo: string | null;
  currentMenu: MenuKey;
  setCurrentMenu: (v: MenuKey) => void;
  currentTag: string;
  setCurrentTag: (v: string) => void;
  /** 收起的玩法（按玩法名） */
  hidden: string[];
  setHidden: Dispatch<SetStateAction<string[]>>;
  /** 上一次刷新时的赔率，用来显示涨跌 */
  cachedOdds: Record<string, number>;
  showSiblings: boolean;
  setShowSiblings: (v: boolean) => void;
}

/** 详情页状态，对应 h5 SportDetail/context/MatchDetailContext */
export const DetailContext = createContext<DetailContextValue | null>(null);

export function useDetail() {
  const ctx = useContext(DetailContext);
  if (!ctx) throw new Error("useDetail 必须在 DetailContext 内使用");
  return ctx;
}

/**
 * 置顶的玩法（按玩法名），存在 localStorage，对应 h5 stores/matchInfo/usePreferredMarketTypeStore。
 * 沿用 h5 zustand persist 的存储格式，两边数据互通。
 */
const PREFERRED_KEY = "matchInfo/PreferredMarketType";
const PREFERRED_EVENT = "h5-preferred-market-change";
const EMPTY: string[] = [];
let cache: { raw: string | null; items: string[] } = { raw: null, items: EMPTY };

function readPreferred() {
  const raw = localStorage.getItem(PREFERRED_KEY);
  if (raw !== cache.raw) {
    let items = EMPTY;
    try {
      items = JSON.parse(raw ?? "null")?.state?.items ?? EMPTY;
    } catch {}
    cache = { raw, items };
  }
  return cache.items;
}

const subscribePreferred = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(PREFERRED_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(PREFERRED_EVENT, cb);
  };
};

export function usePreferredMarkets() {
  const items = useSyncExternalStore(subscribePreferred, readPreferred, () => EMPTY);
  const toggle = (name: string) => {
    const current = readPreferred();
    const next = current.includes(name) ? current.filter((el) => el !== name) : [...current, name];
    localStorage.setItem(PREFERRED_KEY, JSON.stringify({ state: { items: next }, version: 0 }));
    window.dispatchEvent(new Event(PREFERRED_EVENT));
  };
  return { items, toggle };
}
