import { apiRequest } from "@/lib/api-request";
import type { MatchListPage, MatchQuery } from "./types";

/** 去掉空值，对应 h5 utils filterParams */
export function compact<T extends object>(obj: T) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== "")) as Partial<T>;
}

/** 赛事列表（一页）的请求；oddsFormat 为用户设置的赔率格式。服务端和浏览器共用，体育列表和赛事详情都用它 */
export const matchListRequest = (query: Partial<MatchQuery> & { current?: number }, oddsFormat: number) =>
  apiRequest<MatchListPage>("/v1/match/getList", { ...compact(query), oddsFormat });
