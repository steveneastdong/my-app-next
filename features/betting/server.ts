import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";

/** 投注单要用的两张语言表：玩法时段名（period）和比赛阶段名（matchPeriod） */
export type BetLanguage = { period: Record<string, string>; matchPeriod: Record<string, string> };

/** 取自语言文件 /v1/match/language/codeName（与 getSportsLanguage 同一份），很少变化，缓存几小时 */
export async function getBetLanguage(): Promise<BetLanguage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("h5-sports-language");

  const data = await serverPost<Record<string, Record<string, string>>>("/v1/match/language/codeName", { sourceType: 1 });
  return data ? { period: data.period ?? {}, matchPeriod: data.matchPeriod ?? {} } : null;
}
