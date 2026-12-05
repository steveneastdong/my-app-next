"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import deleteTrashImg from "@/assets/h5/sports/img/SportsList/deleteTrash.png";
import { refreshBalance } from "@/domain/wallet";
import { useSession } from "@/lib/session";
import { getOddsSetting, postBetMultiple, postSinglePass } from "./core/api";
import { BetItemRow } from "./bet-item";
import { BetAmount, BetListTitle, Sheet, SubmitButton } from "./bet-list-parts";
import { NumKeyBoard } from "./num-keyboard";
import {
  batchLimits,
  mergeLiveOdds,
  multipleOrderTitle,
  multiplePayload,
  singleOrderTitle,
  singlePassPayload,
  slipTotals,
  sosLabel,
  uuid,
} from "./core/order-payload";
import type { BetLanguage } from "@/domain/sports/bet-language";
import { useBetStore } from "@/domain/sports/bet-store";
import { OrderStatus } from "@/domain/sports/bet-types";
import { useLiveOdds } from "./core/use-live-odds";
import { useOrderTracking } from "./core/use-order-tracking";

/** 盘口设置只在登录后取一次 */
let settingRequest: Promise<{ oddsType: number; oddsChange: number }> | null = null;

/**
 * 投注单弹窗，对应 h5 Betting/BetList：
 * - 打开时每 3 秒查询选中盘口的实时赔率、限额和串关组合（use-live-odds）
 * - 单关（可批量填金额）/ 串关下单，提交后显示确认中 → 已提交 / 提交失败
 * - 订单结果来自 socket 推送，同时每 5 秒轮询未结算注单兜底，每笔订单弹出处理中 → 成功 / 失败提示（use-order-tracking）
 * 金额合计、请求体等计算在 order-payload.ts
 */
export function BetList({ language }: { language: BetLanguage | null }) {
  const { userName, isLogin } = useSession();
  const s = useBetStore();
  const { visible, betList, betAmountValueList, isSelectSeries, sosList, orderStatus, orderRealTimeList, orderSosList } = s;

  const [setting, setSetting] = useState({ oddsType: 1, oddsChange: 1 });
  useEffect(() => {
    if (!isLogin) {
      settingRequest = null;
      return;
    }
    settingRequest ??= getOddsSetting();
    let cancelled = false;
    void settingRequest.then((v) => !cancelled && setSetting(v));
    return () => {
      cancelled = true;
    };
  }, [isLogin]);

  // 打开 / 关闭弹窗都结束上一次下单流程，打开时恢复查询赔率
  const [queryEnabled, setQueryEnabled] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setQueryEnabled(visible);
  }
  const processRef = useRef(0);
  const requestIdRef = useRef("");
  useEffect(() => {
    processRef.current += 1;
    requestIdRef.current = uuid();
  }, [visible]);

  // 实时赔率；失败时保留上一次结果
  const data = useLiveOdds(betList, isSelectSeries, setting.oddsType, queryEnabled);
  useEffect(() => {
    if (data) useBetStore.getState().updateSosList(data.sos ?? []);
  }, [data]);

  const realTimeList = useMemo(() => mergeLiveOdds(betList, data), [data, betList]);
  // 保留上一份用来提示赔率变化，3 秒后清掉
  useEffect(() => {
    useBetStore.getState().setRealTimeList(realTimeList);
    setTimeout(() => useBetStore.getState().clearPrevRealTimeList(), 3000);
  }, [realTimeList]);

  const { watch, handleSubmitResult } = useOrderTracking(userName, processRef);

  // 单关：每个填了金额的选项一笔订单
  function betSinglePass() {
    const amounts = betAmountValueList.filter((el) => Number(el.amountValue) > 0);
    const keys = amounts.map((el) => el.betKey);
    const items = realTimeList.filter((el) => keys.includes(el.betKey)).map((el) => ({ ...el, webSocketId: `${userName}-${uuid()}` }));
    s.startSingleOrder(amounts, items);
    const pid = (processRef.current += 1);

    const promises = watch(
      items.map((el) => el.webSocketId),
      pid,
    );
    const request = postSinglePass(singlePassPayload(items, amounts, setting.oddsChange, requestIdRef.current));
    const orders = items.map((el, i) => ({ webSocketId: el.webSocketId, title: singleOrderTitle(el), promise: promises[i] }));
    handleSubmitResult(request, pid, orders);
    setQueryEnabled(false);
    void refreshBalance();
  }

  // 串关：每个填了金额的组合一笔订单
  function betMultiplePass() {
    const list = sosList
      .map((el, i) => ({ ...el, idx: i + 1 }))
      .filter((el) => Number(el.betAmount) > 0)
      .map((el) => ({ ...el, webSocketId: `${userName}-${uuid()}` }));
    s.startMultipleOrder(list);
    const pid = (processRef.current += 1);

    const promises = watch(
      list.map((el) => el.webSocketId),
      pid,
    );
    const request = postBetMultiple(multiplePayload(list, realTimeList, setting.oddsChange));
    const orders = list.map((el, i) => ({ webSocketId: el.webSocketId, title: multipleOrderTitle(el, el.idx), promise: promises[i] }));
    handleSubmitResult(request, pid, orders);
    setQueryEnabled(false);
    void refreshBalance();
  }

  // 3 秒内只提交一次
  const lastSubmit = useRef(0);
  const handleBet = () => {
    const now = Date.now();
    if (now - lastSubmit.current < 3000) return;
    lastSubmit.current = now;
    if (isSelectSeries) betMultiplePass();
    else betSinglePass();
  };

  const continueBet = () => {
    requestIdRef.current = uuid();
    s.deleteAll();
  };

  const { bet: allBetAmount, win: allCanWinAmount, canSubmit: btnCanSubmit } = slipTotals({ isSelectSeries, sosList, betAmountValueList, realTimeList });
  const { smin: singleSmin, smax: singleSmax } = batchLimits(realTimeList);

  const isMultipleList = betList.length > 1;
  const sosLabels = sosList.map((el, i) => `${sosLabel(el, i + 1)} @${el.sodd.toFixed(2)}`);
  const longestSosLabel = sosLabels.reduce((a, b) => (b.length > a.length ? b : a), "");

  const rows = realTimeList.filter(
    (el) => orderStatus === OrderStatus.Initial || isSelectSeries || orderRealTimeList.some((o) => o.betKey === el.betKey),
  );

  return (
    <Sheet visible={visible} onClose={() => s.setVisible(false)}>
      <div className="popup-container-bet">
        <BetListTitle
          orderStatus={orderStatus}
          betCount={betList.length}
          isSelectSeries={isSelectSeries}
          onSelectSeries={s.setIsSelectSeries}
          bet={allBetAmount}
          win={allCanWinAmount}
          orderSosList={orderSosList}
        />

        <div className="popup-bet-content">
          <div className="straight-bet">
            <div className="straight-bet-list">
              <div className="straight-bet-list-content">
                {rows.map((el) => (
                  <BetItemRow key={el.betKey} item={el} isSelectSeries={isSelectSeries} language={language} />
                ))}
                {isSelectSeries && !isMultipleList && <div className="tipMsg">Vui lòng chọn 2 vé cược trở lên để đặt cược</div>}
              </div>
            </div>

            <div className="straight-bet-bottom-wrap">
              {orderStatus === OrderStatus.Initial && isMultipleList && (
                <div className="straight-bet-content">
                  <div className="straight-fund-all-container">
                    {isSelectSeries ? (
                      sosList.map((el, i) => (
                        <div key={el.sn} className="keyboard-money-container-wrap">
                          <NumKeyBoard
                            smin={el.mi}
                            smax={el.mx}
                            betKey={String(el.sn)}
                            label={
                              <div className="fund-all-title-wrap">
                                <p className="fund-all-title fund-all-title-hidden">{longestSosLabel}</p>
                                <p className="fund-all-title fund-all-title-multi">{sosLabels[i]}</p>
                              </div>
                            }
                          />
                        </div>
                      ))
                    ) : (
                      <div className="keyboard-money-container-wrap">
                        <NumKeyBoard smin={singleSmin} smax={singleSmax} betKey="batchInput" label={<p className="fund-all-title">Cược đơn *{betList.length}</p>} />
                      </div>
                    )}
                  </div>
                  <BetAmount bet={allBetAmount} win={allCanWinAmount} />
                </div>
              )}

              <div className="straight-bet-footer">
                {orderStatus === OrderStatus.Initial ? (
                  <>
                    <div className="bet-delete">
                      <img className="bet-delete-img" src={deleteTrashImg.src} alt="" onClick={s.deleteAll} />
                    </div>
                    <SubmitButton text="ĐẶT CƯỢC" disabled={!btnCanSubmit} onClick={handleBet} />
                  </>
                ) : (
                  <SubmitButton text="TIẾP TỤC CƯỢC" disabled={orderStatus === OrderStatus.Confirm} onClick={continueBet} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
