// 数据访问层。目前读取模拟数据，接入真实接口时只需替换这里的函数实现。
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { MATCHES, NEWS, STANDINGS } from "./mock-data";
import type { Match, SportFilter } from "./types";

const SPORT_FILTERS: SportFilter[] = ["all", "football", "basketball", "tennis", "esports"];

export function parseSport(value: string | string[] | undefined): SportFilter {
  const v = Array.isArray(value) ? value[0] : value;
  return SPORT_FILTERS.includes(v as SportFilter) ? (v as SportFilter) : "all";
}

/** 模拟网络延迟，方便观察流式渲染效果 */
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const bySport = (sport: SportFilter) => (m: { sport: string }) =>
  sport === "all" || m.sport === sport;

/** 直播比分：每次请求都取最新数据，不缓存 */
export async function getLiveMatches(
  sport: SportFilter,
): Promise<(Match & { clock: string })[]> {
  await connection();
  await delay(400);
  const now = Date.now();
  return MATCHES.filter((m) => m.status === "live")
    .filter(bySport(sport))
    .map((m) => ({ ...m, clock: liveClock(m, now) }));
}

/** 单场比赛的实时比分：不缓存 */
export async function getLiveScore(id: string) {
  await connection();
  await delay(300);
  const match = MATCHES.find((m) => m.id === id);
  if (!match) return null;
  return {
    status: match.status,
    homeScore: match.homeScore ?? 0,
    awayScore: match.awayScore ?? 0,
    clock: match.status === "live" ? liveClock(match, Date.now()) : null,
  };
}

/** 直播进度描述（模拟）：根据当前时间推进比赛时钟 */
export function liveClock(match: Match, now: number): string {
  const tick = Math.floor(now / 60_000);
  const base = match.liveBase ?? 0;
  switch (match.sport) {
    case "football":
      return `${Math.min(90, base + (tick % 20))}'`;
    case "basketball":
      return `第 ${base} 节 ${String(11 - (tick % 12)).padStart(2, "0")}:00`;
    case "tennis":
      return `第 ${base} 盘`;
    case "esports":
      return `第 ${base} 局`;
  }
}

/** 焦点赛事 */
export async function getFeaturedMatch(): Promise<Match> {
  "use cache";
  cacheLife("minutes");
  cacheTag("matches");
  await delay(200);
  return MATCHES.find((m) => m.id === "m1")!;
}

/** 赛程：变化不频繁，按分钟缓存 */
export async function getUpcomingMatches(sport: SportFilter): Promise<Match[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("matches");
  await delay(300);
  return MATCHES.filter((m) => m.status === "upcoming").filter(bySport(sport));
}

/** 最近赛果 */
export async function getRecentResults(sport: SportFilter): Promise<Match[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("matches");
  await delay(300);
  return MATCHES.filter((m) => m.status === "finished").filter(bySport(sport));
}

/** 积分榜：按小时缓存 */
export async function getStandings(league: "football" | "basketball") {
  "use cache";
  cacheLife("hours");
  cacheTag("standings");
  await delay(300);
  return STANDINGS[league];
}

/** 新闻资讯 */
export async function getNews(sport: SportFilter) {
  "use cache";
  cacheLife("minutes");
  cacheTag("news");
  await delay(250);
  return NEWS.filter(bySport(sport));
}
