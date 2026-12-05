"use client";

import { post, send } from "@/lib/request";
import { sportsRequests } from "./shared";
import type { MatchQuery, OnSaleLeague } from "@/domain/sports/types";
import { getOddsType } from "@/lib/storage";

/** 用户设置的赔率格式，对应 h5 localStorage oddsType */
export const oddsType = getOddsType;

/** 赛事统计（各分类、各运动的赛事数量） */
export const getMatchStatistical = () => send(sportsRequests.statistical());

/** 赛事列表 */
export const getMatchList = (query: Partial<MatchQuery> & { current?: number }, signal?: AbortSignal) =>
  send(sportsRequests.list(query, oddsType()), signal);

/** 首页置顶的热门赛事 */
export const getConfigHotMatchList = (userName: string | null) => send(sportsRequests.hot(userName, oddsType()));

/** 关注 / 取消关注 */
export const postMatchSubscribe = (params: { matchId: number; sportId: number; isSubscribe: boolean; type: number; userName: string | null }) =>
  post("/v1/match/subscribe", params);

/** 当前在售的联赛（联赛筛选用） */
export const getOnSaleLeagues = (params: { type: number; sportId: number; beginTime: number | null; endTime: number | null }) =>
  post<OnSaleLeague[]>("/v1/match/getOnSaleLeagues", { ...params, oddsType: oddsType() });

/** 串关 / 早盘的按天赛事数量（需要登录） */
export const getMatchCount = (sportId: number | null) =>
  post<{ dl: { bt: number; c: number }[]; o: { c: number; bt: number | null } }>("/v1/match/matchCount", { sportId });
