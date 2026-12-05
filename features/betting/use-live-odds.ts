"use client";

import { useEffect, useMemo, useState } from "react";
import { queryBetOdds } from "./api";
import type { BetItem, JumpLineResult } from "@/domain/sports/bet-types";

/**
 * 投注单打开时每 3 秒查询选中盘口的实时赔率、限额和串关组合；失败时保留上一次结果。
 * 没有用 lib/use-polling：这里换了盘口要立刻取消上一次请求并重新查，而且赔率不能因为失败就拉长间隔
 */
export function useLiveOdds(betList: BetItem[], isSelectSeries: boolean, oddsType: number, enabled: boolean) {
  const [data, setData] = useState<JumpLineResult | null>(null);
  const params = useMemo(
    () => ({
      betMatchMarketList: betList.map((el) => ({ matchId: el.matchId, marketId: el.marketId, type: el.ty, oddsType })),
      channelType: 1,
      currencyId: 1000,
      isSelectSeries,
    }),
    [betList, isSelectSeries, oddsType],
  );
  const paramsKey = JSON.stringify(params);
  useEffect(() => {
    if (!enabled) return;
    const query = JSON.parse(paramsKey) as typeof params;
    let ctrl: AbortController | undefined;
    const run = async () => {
      if (document.visibilityState !== "visible") return;
      if (query.betMatchMarketList.length === 0) return setData({ bms: [], sos: [] });
      ctrl?.abort();
      ctrl = new AbortController();
      try {
        const res = await queryBetOdds(query, ctrl.signal);
        if (res.code === 0 && res.data) setData(res.data);
      } catch {}
    };
    void run();
    const timer = setInterval(() => void run(), 3000);
    return () => {
      clearInterval(timer);
      ctrl?.abort();
    };
  }, [paramsKey, enabled]);
  return data;
}
