import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverGet } from "@/lib/h5/server";
import type { ApiResult } from "@/lib/h5/types";
import type { MatchDetail } from "./types";

/** FB 数据源的服务地址（会员后台下发），很少变化 */
export async function getFbApiUrl(): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("h5-fb-api-url");
  return serverGet<string>("/v1/match/getUrl");
}

/**
 * 赛事详情首屏数据（未登录视角）。赔率实时变化，只缓存几秒；取不到时返回 null，由浏览器自己请求。
 */
export async function getMatchDetailInitial(matchId: number): Promise<MatchDetail | null> {
  "use cache";
  cacheLife("seconds");
  cacheTag("h5-sport-detail");

  const base = await getFbApiUrl();
  if (!base || !Number.isFinite(matchId)) return null;
  try {
    const res = await fetch(`${base}/v1/match/getMatchDetail`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matchId, oddsType: 1, languageType: "VIE" }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResult<MatchDetail>;
    if (json.code !== 0 || !json.data) return null;
    return { ...json.data, mg: (json.data.mg ?? []).map((el, index) => ({ ...el, index })) };
  } catch {
    return null;
  }
}
