"use client";

import { fbPost } from "@/features/sport-detail/api";
import { post } from "@/lib/h5/request";
import type { CashOutPrice, GameBetSum, GameRecordPage, MatchResultNsg, OrderListPage } from "./types";

/** 注单相关接口，对应 h5 api/notes */

/** 体育注单列表（isSettled 区分未结算 / 已结算） */
export const getOrderList = (params: { data: Record<string, unknown>; current: number; size: number }) =>
  post<OrderListPage>("/bet/orderBet/list", params);

/** 批量取提前结算报价（FB 接口）；mxc 为每单最多可提前结算次数 */
export const getCashOutPrice = (orderIds: string[]) =>
  fbPost<{ mxc: number; pr: CashOutPrice[] }>("/v1/order/cashOut/price", { orderIds, languageType: "VIE" });

/** 提前结算 / 部分提前结算 */
export const cashOutBet = (params: {
  userName: string | null;
  channelType: number;
  orderNo: string;
  cashOutAmount: number;
  unitCashOutPayoutAmount: number;
  acceptOddsChange: boolean;
  seriesType: number;
}) => post<{ cashOutId: string }>("/order/cashOut/bet", params);

/** 预约提前结算 */
export const cashOutReserve = (params: { channelType: number; orderNo: string; cashOutAmount: number; cashOutPayoutAmount: number; seriesType: number }) =>
  post("/order/cashOutReserve/bet", params);

/** 取消预约提前结算 */
export const cancelCashOutReserve = (params: { channelType: number; reserveCashOutId: string }) => post("/order/cashOutReserve/cancel", params);

/** 查询提前结算订单状态：0 / 1 处理中，4 / 5 成功，其余失败 */
export const queryCashOut = (cashOutIds: string[]) => post<{ orderStatus: number }[]>("/order/cashOut/queryCashOut", { channelType: 1, cashOutIds });

/** 赛事公告：最新 10 条 / 分页 */
export type Bulletin = { id: string; title: string; content: string; publishTime: number };
export const getTopBulletins = () => post<Bulletin[]>("/system/bulletin/listTop", { channelType: 1 });
export const getBulletinPage = (page: number, size = 20) =>
  post<{ list: Bulletin[]; totalPage: number }>("/system/bulletin/listPage", { page, size, channelType: 1 });

/** 游戏注单：三方游戏记录（按厅方 / 游戏类型分页）、按游戏汇总的统计、所有厅方名（h5 未使用） */
export const getGameBetList = (params: {
  data: { startTime: number; endTime: number; casinoName: string; gameType: number | string };
  current: number;
  size: number;
}) => post<GameRecordPage>("/member/betting/gameBetList", params);
/** gameType 为空时查全部；gameDevice 固定 "2"（H5） */
export const getGameBetTotal = (params: { startTime: number; endTime: number; gameType?: number | null; gameDevice: string }) =>
  post<GameBetSum[]>("/member/betting/gameBetByChannel", params);
export const getAllCasinoNames = () => post<unknown>("/member/casino/getAllCasinoName", {});

/** 赛果详情（各阶段比分），对应 h5 api/match getMatchResult */
export const getMatchResultInfo = (matchId: number) =>
  post<{ nsg: MatchResultNsg[] }>("/v1/match/matchResultInfo", { matchId, languageType: "VIE" });

/** 语言文件（阶段名、运动名等），整份缓存在内存里，对应 h5 auth-context fbLanguageFile */
let languageFile: Promise<Record<string, Record<string, string>>> | null = null;
export function getLanguageFile() {
  languageFile ??= post<Record<string, Record<string, string>>>("/v1/match/language/codeName", { sourceType: 1 })
    .then((res) => {
      if (res.code !== 0 || !res.data) throw res;
      return res.data;
    })
    .catch((e) => {
      languageFile = null;
      throw e;
    });
  return languageFile;
}
