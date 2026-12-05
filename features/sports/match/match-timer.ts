"use client";

import { useHydrated } from "@/lib/hooks";
import { COUNTDOWN_SIDS, showByMatchStatus } from "@/domain/sports/constants";
import { useMatchClock } from "@/domain/sports/match-clock";
import { useSports } from "../core/store";
import type { MatchItem } from "@/domain/sports/types";
import { formatBeginTime } from "@/domain/sports/utils";

/**
 * 比赛计时，对应 h5 hooks/useMatchTimer：
 * 进行中的比赛按接口给的秒数每秒走表（篮球、冰球等倒计时），未开赛显示开赛时间。
 */
export function useMatchTimer(item: MatchItem) {
  const periods = useSports((s) => s.language?.matchPeriod);
  const hydrated = useHydrated();
  const { play } = showByMatchStatus(item.ms);
  const mc = item.mc;
  const matchTime = useMatchClock({ second: mc?.s, pe: mc?.pe, running: !!(play && mc?.s && mc?.r), countDown: COUNTDOWN_SIDS.includes(item.sid) });

  if (!play) return { matchPeriod: "", matchTime: hydrated ? formatBeginTime(item.bt) : "" };
  return { matchPeriod: (mc?.pe != null && periods?.[mc.pe]) || "", matchTime };
}
