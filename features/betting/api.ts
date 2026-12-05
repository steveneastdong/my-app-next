"use client";

import { fbPost } from "@/lib/fb-api";
import { post } from "@/lib/request";
import { setOddsType } from "@/lib/storage";
import type { JumpLineResult } from "@/domain/sports/bet-types";

/** 投注前查询选中盘口的实时赔率、限额和串关组合，对应 h5 api/bet queryTheOddOfBetting */
export const queryBetOdds = (
  params: {
    betMatchMarketList: { matchId: number; marketId: number; type: number; oddsType: number }[];
    channelType: number;
    currencyId: number;
    isSelectSeries: boolean;
  },
  signal?: AbortSignal,
) => fbPost<JumpLineResult>("/v1/order/batchBetMatchMarketOfJumpLine", { ...params, languageType: "VIE" }, signal);

/** 下单返回每笔订单的三方订单号 */
type OrderResult = { id: string; websocketId?: string }[];

/** 单关投注 / 串关投注，对应 h5 postBetSinglePass / postBetMultiple */
export const postSinglePass = (params: unknown) => post<OrderResult>("/order/singlePass", params);
export const postBetMultiple = (params: unknown) => post<OrderResult>("/order/betMultiple", params);

/** 未结算注单（投注后轮询订单结果用），对应 h5 api/notes fetchGameBetByChannelByService */
export const getUnsettledOrders = (userName: string) =>
  post<{ list?: { betStatus: number; thirdOrderNo: string }[] }>("/bet/orderBet/list", {
    data: { isSettled: false, currencyId: 1000, userName },
    current: 1,
    size: 50,
  });

type SettingItem = { codes: string; secondList?: { codes: string; setValue: number }[] };

const ODDS_TYPE: Record<string, number> = { odds_type_1: 1, odds_type_2: 2, odds_type_3: 3, odds_type_4: 4 };
const ODDS_CHANGE: Record<string, number> = { betting_rules_1: 1, betting_rules_2: 2, betting_rules_3: 0 };

/**
 * 盘口设置：盘口类型（欧 / 港 / 马来 / 印尼）和是否接受赔率变化，对应 h5 stores/matchInfo 的 useOddsType / useOddsChange。
 * 没取到时与 h5 一样默认欧盘、接受最优赔率
 */
export async function getOddsSetting() {
  let oddsType = 1;
  let oddsChange = 1;
  try {
    const { data } = await post<SettingItem[]>("/v1/match/config/info", { sourceType: 1 });
    const pick = (codes: string) => data?.find((el) => el.codes === codes)?.secondList?.find((el) => el.setValue === 1)?.codes;
    oddsType = ODDS_TYPE[pick("odds_type") ?? ""] ?? 1;
    oddsChange = ODDS_CHANGE[pick("betting_rules") ?? ""] ?? 1;
    setOddsType(oddsType);
  } catch {}
  return { oddsType, oddsChange };
}
