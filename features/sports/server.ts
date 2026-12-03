import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";
import { DEFAULT_QUERY, SPORTS_ORDER } from "./constants";
import type { MatchItem, MatchListPage, MatchQuery, SportsLanguage, Statistics } from "./types";

/**
 * 语言文件（运动名、比赛阶段名等），对应 h5 auth-context 里的 fbLanguageFile。
 * 整份有 40 多 KB，页面只用到其中几张表，只把这几张传给浏览器。很少变化，缓存几小时。
 */
export async function getSportsLanguage(): Promise<SportsLanguage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("h5-sports-language");

  const data = await serverPost<Record<string, Record<string, string>>>("/v1/match/language/codeName", { sourceType: 1 });
  return data ? { sports: data.sports ?? {}, matchPeriod: data.matchPeriod ?? {}, matchStatus: data.matchStatus ?? {} } : null;
}

/** 与 h5 NavBar 一致：当前运动在该分类下没有赛事时，换成排序最靠前的有赛事的运动 */
function pickSportId(statistics: Statistics | null, type: number, sportId: number) {
  const ssl = statistics?.sl.find((el) => el.ty === type)?.ssl ?? [];
  if (ssl.some((el) => el.sid === sportId && el.c > 0)) return sportId;
  const active = new Set(ssl.filter((el) => el.c > 0).map((el) => el.sid));
  return SPORTS_ORDER.find((sid) => active.has(sid)) ?? sportId;
}

export type SportsInitial = {
  query: MatchQuery;
  statistics: Statistics | null;
  /** 第一页赛事；取数失败为 null，浏览器会自己请求 */
  firstPage: MatchListPage | null;
  /** 热门赛事；取数失败为 null */
  hot: MatchItem[] | null;
};

/**
 * 体育列表首屏数据：赛事统计、默认分类（滚球）的第一页赛事、热门赛事。都是公开接口（未登录视角）。
 * 赔率实时变化，只缓存几秒，因此这部分在请求时渲染，不进预渲染的页面外壳。
 */
export async function getSportsInitial(): Promise<SportsInitial> {
  "use cache";
  cacheLife("seconds");
  cacheTag("h5-sports");

  const [statistics, hot] = await Promise.all([
    serverPost<Statistics>("/v1/match/statistical", {}),
    serverPost<MatchItem[]>("/v1/match/getHotMatchList", { userName: null, oddsType: 1 }),
  ]);

  const query: MatchQuery = { ...DEFAULT_QUERY, sportId: pickSportId(statistics, DEFAULT_QUERY.type, DEFAULT_QUERY.sportId ?? 1) };
  const { beginTime, endTime, ...rest } = query;
  const firstPage = statistics
    ? await serverPost<MatchListPage>("/v1/match/getList", { ...rest, ...(beginTime ? { beginTime } : {}), ...(endTime ? { endTime } : {}), page: 1 })
    : null;

  return { query, statistics, firstPage, hot };
}
