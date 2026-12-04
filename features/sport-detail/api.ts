"use client";

import { fbPost } from "@/lib/fb-api";
import { post } from "@/lib/request";
import { getOddsType } from "@/lib/storage";
import type { MatchDetail } from "./types";

/** 赛事详情；给每个玩法补上原始顺序 index，用于排序 */
export async function getMatchDetail(matchId: number, signal?: AbortSignal) {
  const res = await fbPost<Omit<MatchDetail, "mg"> & { mg?: Omit<MatchDetail["mg"][number], "index">[] }>(
    "/v1/match/getMatchDetail",
    { matchId, oddsType: getOddsType(), languageType: "VIE" },
    signal,
  );
  const data = res.data ? ({ ...res.data, mg: (res.data.mg ?? []).map((el, index) => ({ ...el, index })) } as MatchDetail) : undefined;
  return { ...res, data };
}

/** 看视频的时长统计（已登录才上报），对应 h5 api/match matchVideoStatistics */
export const matchVideoStatistics = (params: Record<string, unknown>) => post("/chat/sport/chat/video/statistics/add", params).catch(() => {});
