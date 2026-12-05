"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { queryBetOdds } from "./api";
import type { BetItem, JumpLineResult } from "@/domain/sports/bet-types";

const NO_ODDS: JumpLineResult = { bms: [], sos: [] };

/**
 * 投注单打开时每 3 秒查询选中盘口的实时赔率、限额和串关组合，对应 h5 BetList 里的 useQuery（refetchInterval: 3000）。
 * 换了盘口立刻取消上一次请求并重新查；页面在后台时暂停；失败不拉长间隔，照常 3 秒后再查。
 */
export function useLiveOdds(betList: BetItem[], isSelectSeries: boolean, oddsType: number, enabled: boolean) {
  const params = useMemo(
    () => ({
      betMatchMarketList: betList.map((el) => ({ matchId: el.matchId, marketId: el.marketId, type: el.ty, oddsType })),
      channelType: 1,
      currencyId: 1000,
      isSelectSeries,
    }),
    [betList, isSelectSeries, oddsType],
  );
  const { data = null } = useQuery({
    queryKey: ["betting", "live-odds", params],
    queryFn: async ({ signal }) => {
      if (params.betMatchMarketList.length === 0) return NO_ODDS;
      const res = await queryBetOdds(params, signal);
      // 接口返回业务失败时抛出，保留上一次的结果（h5 这里会把结果清空，沿用迁移前的做法）
      if (res.code !== 0 || !res.data) throw new Error(`实时赔率接口返回 code ${res.code}`);
      return res.data;
    },
    enabled,
    refetchInterval: 3000,
    // 换了盘口后，新结果回来之前沿用上一次的结果
    placeholderData: keepPreviousData,
    // 每次查到结果都给一个新对象：投注单靠它重新同步串关组合，内容没变时也要同步（组合可能在别处被清空过）
    structuralSharing: false,
  });
  return data;
}
