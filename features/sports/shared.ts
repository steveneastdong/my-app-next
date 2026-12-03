import { SPORTS_ORDER } from "./constants";
import type { MatchItem, MatchListPage, MatchQuery, Statistics } from "./types";

/**
 * 服务端（server.ts → serverPost）和浏览器（api.ts → post）共用的接口定义与规则，
 * 接口路径、参数整理只在这里写一次。
 */

/** 一个接口请求：路径 + 请求体；T 只用来标注返回数据的类型 */
export type ApiRequest<T> = { path: string; body: unknown; __result?: T };

const request = <T>(path: string, body: unknown): ApiRequest<T> => ({ path, body });

/** 去掉空值，对应 h5 utils filterParams */
export function compact<T extends object>(obj: T) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== "")) as Partial<T>;
}

export const sportsRequests = {
  /** 赛事统计（各分类、各运动的赛事数量） */
  statistical: () => request<Statistics>("/v1/match/statistical", {}),
  /** 赛事列表（一页）；oddsFormat 为用户设置的赔率格式 */
  list: (query: Partial<MatchQuery> & { current?: number }, oddsFormat: number) =>
    request<MatchListPage>("/v1/match/getList", { ...compact(query), oddsFormat }),
  /** 首页置顶的热门赛事 */
  hot: (userName: string | null, oddsType: number) => request<MatchItem[]>("/v1/match/getHotMatchList", { userName, oddsType }),
};

/**
 * 某分类下要显示的运动，与 h5 NavBar 一致：sportId 在该分类下有赛事就保留，
 * 否则换成排序最靠前的有赛事的运动；都没有时保持原值
 */
export function pickSportId(statistics: Statistics | null, type: number, sportId: number) {
  const ssl = statistics?.sl.find((el) => el.ty === type)?.ssl ?? [];
  if (ssl.some((el) => el.sid === sportId && el.c > 0)) return sportId;
  const active = new Set(ssl.filter((el) => el.c > 0).map((el) => el.sid));
  return SPORTS_ORDER.find((sid) => active.has(sid)) ?? sportId;
}

/** 列表查询条件的标识：条件相同则数据可复用 */
export const queryKey = (query: MatchQuery) => JSON.stringify(query);
