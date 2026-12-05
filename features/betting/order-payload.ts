import { optionName, typeTitle, winAmount } from "@/domain/sports/odds";
import type { BetAmountValue, BetItem, JumpLineResult, SosItem } from "@/domain/sports/bet-types";

/**
 * 投注单里不依赖界面的计算：合并实时赔率、合计金额、能否提交、下单请求体。
 * 都是纯函数，单测见 order-payload.test.ts
 */

/** crypto.randomUUID 只在 https / localhost 下可用 */
export const uuid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;

/** 串关组合名，如 3x1*4，全串关为 第几项x场数*场数 */
export const sosLabel = (el: SosItem, idx: number) => (el.sn ? `${el.sn}x1*${el.in}` : `${idx}x${el.in}*${el.in}`);

/** 投注单合并实时赔率；盘口未开售（ss 为 -1）时只更新状态和限额，不更新赔率 */
export function mergeLiveOdds(betList: BetItem[], data: JumpLineResult | null): BetItem[] {
  return betList.map((item): BetItem => {
    const found = data?.bms.find((el) => el.mid === item.marketId);
    if (!found) return item;
    const base = { ...item, odt: found.op?.odt ?? item.odt, au: found.au, ss: found.ss, smin: found.smin, smax: found.smax };
    if (found.ss === -1) return base;
    return { ...base, ip: found.ip, od: found.op?.od ?? item.od, bod: found.op?.bod ?? item.bod };
  });
}

type SlipState = { isSelectSeries: boolean; sosList: SosItem[]; betAmountValueList: BetAmountValue[]; realTimeList: BetItem[] };

const amountOf = (list: BetAmountValue[], betKey: string) => list.find((a) => a.betKey === betKey)?.amountValue;

/** 合计投注额、合计可赢额、能否提交 */
export function slipTotals({ isSelectSeries, sosList, betAmountValueList, realTimeList }: SlipState) {
  if (isSelectSeries) {
    return {
      bet: sosList.reduce((sum, el) => sum + Number(el.betAmount) * el.in, 0),
      win: sosList.reduce((sum, el) => (el.betAmount ? sum + Number(el.betAmount) * (el.sodd - el.in) : sum), 0),
      canSubmit: sosList.every((el) => !el.betAmount || Number(el.betAmount) >= Number(el.mi)) && sosList.some((el) => el.betAmount),
    };
  }
  return {
    bet: betAmountValueList.reduce((sum, el) => sum + Number(el.amountValue), 0),
    win: realTimeList.reduce((sum, el) => sum + winAmount(el.odt, amountOf(betAmountValueList, el.betKey), el.od), 0),
    canSubmit:
      realTimeList.every((el) => {
        const amount = amountOf(betAmountValueList, el.betKey);
        return !amount || (Number(amount) >= Number(el.smin) && el.ss === 1);
      }) && betAmountValueList.some((el) => Number(el.amountValue) > 0),
  };
}

/** 批量金额的限额：最小取各项最大的下限，最大取各项最小的上限 */
export const batchLimits = (realTimeList: BetItem[]) => ({
  smin: realTimeList.reduce((max, el) => (el.smin > max ? el.smin : max), 0),
  smax: realTimeList.reduce((min, el, i) => (i === 0 || el.smax < min ? el.smax : min), 0),
});

type Tracked<T> = T & { webSocketId: string };

/** 单关请求体：每个填了金额的选项一笔订单 */
export function singlePassPayload(items: Tracked<BetItem>[], amounts: BetAmountValue[], oddsChange: number, requestId: string) {
  return {
    requestId,
    singleBetList: items.map((el) => ({
      webSocketId: el.webSocketId,
      unitStake: Number(amountOf(amounts, el.betKey)),
      oddsChange,
      betOptionList: [
        {
          matchId: el.matchId,
          marketId: el.marketId,
          odds: el.od,
          betOdds: el.bod,
          optionType: el.ty,
          oddsFormat: el.odt,
          sportId: el.teamInfo.sid,
          market: el.type,
          marketTag: el.tps ? el.tps.join(",") : "",
          marketName: el.mgNm,
          optionName: optionName(el),
        },
      ],
    })),
    currencyId: 1000,
    channelType: 1,
  };
}

/** 单关订单提示的标题 */
export function singleOrderTitle(el: BetItem) {
  const t = el.teamInfo;
  const head = t.ts.length > 0 ? `${t.ts[0]?.na} vs ${t.ts[1]?.na}` : t.nm;
  return `${head} - ${el.type ? `${typeTitle(el.type)} -` : ""} ${el.mgNm} @${Number(el.bod).toFixed(2)}`;
}

/** 串关请求体：每个填了金额的组合一笔订单，选项是投注单里的全部盘口 */
export function multiplePayload(list: Tracked<SosItem>[], realTimeList: BetItem[], oddsChange: number) {
  return {
    betMultipleData: list.map((el) => ({
      betOdds: el.sodd,
      webSocketId: el.webSocketId,
      itemCount: el.in,
      seriesValue: el.sn,
      unitStake: Number(el.betAmount),
      oddsChange,
    })),
    betOptionList: realTimeList.map((el) => ({
      matchId: el.matchId,
      marketId: el.marketId,
      odds: el.od,
      optionType: el.ty,
      oddsFormat: 1,
      sportId: el.teamInfo.sid,
      market: el.type,
      marketTag: el.tps ? el.tps.join(",") : "",
      marketName: el.mgNm,
      optionName: optionName(el),
    })),
    currencyId: 1000,
    channelType: 1,
  };
}

/** 串关订单提示的标题 */
export const multipleOrderTitle = (el: SosItem, idx: number) => `Cược xiên - ${sosLabel(el, idx)} @${el.sodd.toFixed(2)}`;
