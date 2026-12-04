"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import walletBetSvg from "@/assets/h5/common/svg/walletBet.svg";
import loadingImg from "@/assets/h5/sports/img/loading.png";
import orderFailImg from "@/assets/h5/sports/img/order-fail.png";
import orderSuccessImg from "@/assets/h5/sports/img/order-success.png";
import deleteTrashImg from "@/assets/h5/sports/img/SportsList/deleteTrash.png";
import orderFailSvg from "@/assets/h5/sports/svg/order-fail.svg";
import orderLoadingSvg from "@/assets/h5/sports/svg/order-loading.svg";
import orderSuccessSvg from "@/assets/h5/sports/svg/order-success.svg";
import { refreshBalance, useWallet } from "@/features/shell/wallet";
import { usePolling } from "@/features/sports/core/polling";
import { useSession } from "@/lib/h5/session";
import type { ApiResult } from "@/lib/h5/types";
import { getOddsSetting, getUnsettledOrders, postBetMultiple, postSinglePass, queryBetOdds } from "./api";
import { BetItemRow } from "./bet-item";
import { NumKeyBoard } from "./num-keyboard";
import { formatFloat, optionName, typeTitle, winAmount } from "./odds";
import { onOrderEvent, publishOrderEvent } from "./order-events";
import type { BetLanguage } from "./server";
import { useBetStore } from "./store";
import { OrderStatus, type BetItem, type JumpLineResult, type SosItem } from "./types";

/** crypto.randomUUID 只在 https / localhost 下可用 */
const uuid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;

/** 串关组合名，如 3x1*4，全串关为 第几项x场数*场数 */
const sosLabel = (el: SosItem, idx: number) => (el.sn ? `${el.sn}x1*${el.in}` : `${idx}x${el.in}*${el.in}`);

/** 盘口设置只在登录后取一次 */
let settingRequest: Promise<{ oddsType: number; oddsChange: number }> | null = null;

/** 下单后的提示：处理中 → 成功 / 失败，对应 h5 BetList handleToast */
function orderToast(promise: Promise<unknown>, title: string) {
  const content = (kind: "loading" | "success" | "fail", icon: { src: string }, text: string) => (
    <div className={`dialog-order dialog-order-${kind}`}>
      <div className="iconStarSvg">
        <img src={icon.src} alt="" />
      </div>
      <div className="dialog-text">
        <div className="dialog-text-title">{text}</div>
        <div className="dialog-text-content">{title}</div>
      </div>
    </div>
  );
  void toast
    .promise(
      promise,
      {
        loading: content("loading", orderLoadingSvg, "VÉ CƯỢC ĐANG XỬ LÝ"),
        success: content("success", orderSuccessSvg, "VÉ CƯỢC THÀNH CÔNG"),
        error: content("fail", orderFailSvg, "VÉ CƯỢC THẤT BẠI"),
      },
      { className: "fix-toast-container", style: { margin: 0, padding: 0 }, duration: 4000, icon: null },
    )
    .catch(() => {});
}

/** 合计金额：投注额和可赢额，对应 h5 BetList/BetAmount */
function BetAmount({ bet, win }: { bet: number; win: number }) {
  return (
    <div className="total-amount">
      <div className="amount-item bit-amout">
        <p className="name">Tiền cược:</p>
        <p className="value capital">&nbsp;{bet.toFixed(2)}</p>
      </div>
      <div className="amount-item win-amout">
        <p className="name">Có thể thắng: </p>
        <p className="value capital">&nbsp;{win.toFixed(2)}</p>
      </div>
    </div>
  );
}

function SubmitButton({ text, disabled, onClick }: { text: string; disabled?: boolean; onClick: () => void }) {
  return (
    <div
      className={`bet-submit-button${disabled ? " isDisabled" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {text}
    </div>
  );
}

/** 底部弹出层：打开时滑入，关闭时滑出后再卸载（原来是 antd-mobile Popup） */
function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const [rendered, setRendered] = useState(visible);
  if (visible && !rendered) setRendered(true);
  if (!rendered) return null;
  return (
    <div className={`popup-bet${visible ? "" : " popup-bet-leaving"}`}>
      <div className="popup-bet-mask" onClick={onClose} />
      <div className="popup-bet-body" onAnimationEnd={() => !visible && setRendered(false)}>
        {children}
      </div>
    </div>
  );
}

type Pending = { webSocketId: string; thirdOrderNo?: string; pid: number; resolve: () => void; reject: () => void };

/**
 * 投注单弹窗，对应 h5 Betting/BetList：
 * - 打开时每 3 秒查询选中盘口的实时赔率、限额和串关组合
 * - 单关（可批量填金额）/ 串关下单，提交后显示确认中 → 已提交 / 提交失败
 * - 订单结果来自 socket 推送，同时每 5 秒轮询未结算注单兜底，每笔订单弹出处理中 → 成功 / 失败提示
 */
export function BetList({ language }: { language: BetLanguage | null }) {
  const { userName, isLogin } = useSession();
  const pathname = usePathname();
  const balance = useWallet((s) => s.balance);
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
  const [data, setData] = useState<JumpLineResult | null>(null);
  const params = useMemo(
    () => ({
      betMatchMarketList: betList.map((el) => ({ matchId: el.matchId, marketId: el.marketId, type: el.ty, oddsType: setting.oddsType })),
      channelType: 1,
      currencyId: 1000,
      isSelectSeries,
    }),
    [betList, isSelectSeries, setting.oddsType],
  );
  const paramsKey = JSON.stringify(params);
  useEffect(() => {
    if (!queryEnabled) return;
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
  }, [paramsKey, queryEnabled]);

  useEffect(() => {
    if (data) useBetStore.getState().updateSosList(data.sos ?? []);
  }, [data]);

  // 投注单合并实时赔率
  const realTimeList = useMemo(
    () =>
      betList.map((item): BetItem => {
        const found = data?.bms.find((el) => el.mid === item.marketId);
        if (!found) return item;
        const base = { ...item, odt: found.op?.odt ?? item.odt, au: found.au, ss: found.ss, smin: found.smin, smax: found.smax };
        if (found.ss === -1) return base;
        return { ...base, ip: found.ip, od: found.op?.od ?? item.od, bod: found.op?.bod ?? item.bod };
      }),
    [data, betList],
  );
  // 保留上一份用来提示赔率变化，3 秒后清掉
  useEffect(() => {
    useBetStore.getState().setRealTimeList(realTimeList);
    setTimeout(() => useBetStore.getState().clearPrevRealTimeList(), 3000);
  }, [realTimeList]);

  // ---- 订单结果 ----
  const pendingRef = useRef(new Map<string, Pending>());
  const [polling, setPolling] = useState(false);
  useEffect(
    () =>
      onOrderEvent((e) => {
        const isCurrent = (pid: number) => pid === processRef.current;
        for (const p of [...pendingRef.current.values()]) {
          if (e.webSocketId !== p.webSocketId && !(p.thirdOrderNo && e.thirdOrderNo === p.thirdOrderNo)) continue;
          if (e.betStatus === 4) {
            pendingRef.current.delete(p.webSocketId);
            setTimeout(() => {
              if (isCurrent(p.pid)) useBetStore.getState().setOrderStatus(OrderStatus.Success);
              p.resolve();
            }, 1500);
          } else if (e.betStatus === 2 || e.betStatus === 3) {
            pendingRef.current.delete(p.webSocketId);
            if (isCurrent(p.pid)) useBetStore.getState().setOrderStatus(OrderStatus.Fail);
            p.reject();
          }
        }
        if (pendingRef.current.size === 0) setPolling(false);
      }),
    [],
  );

  // 投注后轮询未结算注单（注单页自己会刷新，不重复请求）
  usePolling(
    async () => {
      if (!userName) return false;
      const res = await getUnsettledOrders(userName);
      if (res.code) return false;
      res.data?.list?.forEach((el) => publishOrderEvent({ webSocketId: "", thirdOrderNo: el.thirdOrderNo, betStatus: el.betStatus }));
      return true;
    },
    5000,
    { enabled: polling && !!userName && pathname !== "/notes/sport" },
  );

  /** 为每笔订单登记等待结果，返回对应的 promise（用于提示） */
  function watch(ids: string[], pid: number) {
    setPolling(true);
    return ids.map(
      (webSocketId) =>
        new Promise<void>((resolve, reject) => {
          pendingRef.current.set(webSocketId, { webSocketId, pid, resolve, reject });
        }),
    );
  }

  /** 提交结果：失败提示并标记提交失败；成功记下三方订单号、弹出每笔订单的提示，再标记已提交 */
  function handleSubmitResult(
    request: Promise<ApiResult<{ id: string; websocketId?: string }[]>>,
    pid: number,
    orders: { webSocketId: string; title: string; promise: Promise<void> }[],
  ) {
    const fail = (msg?: string) => {
      if (msg) toast.error(msg);
      orders.forEach((o) => pendingRef.current.delete(o.webSocketId));
      if (pendingRef.current.size === 0) setPolling(false);
      if (pid === processRef.current) useBetStore.getState().setOrderStatus(OrderStatus.SubmitError);
    };
    request
      .then((res) => {
        if (res.code !== 0) return fail(res.msg);
        for (const o of orders) {
          const p = pendingRef.current.get(o.webSocketId);
          const found = res.data?.find((el) => el?.websocketId === o.webSocketId);
          if (p && found) p.thirdOrderNo = found.id;
          orderToast(o.promise, o.title);
        }
        setTimeout(() => {
          if (pid === processRef.current) useBetStore.getState().setOrderStatus(OrderStatus.Submit);
        });
      })
      // 登录过期等情况请求封装已经弹过提示
      .catch((e: unknown) => fail(typeof e === "string" ? e : undefined));
  }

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
    const request = postSinglePass({
      requestId: requestIdRef.current,
      singleBetList: items.map((el) => ({
        webSocketId: el.webSocketId,
        unitStake: Number(amounts.find((a) => a.betKey === el.betKey)?.amountValue),
        oddsChange: setting.oddsChange,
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
    });
    const orders = items.map((el, i) => {
      const t = el.teamInfo;
      const head = t.ts.length > 0 ? `${t.ts[0]?.na} vs ${t.ts[1]?.na}` : t.nm;
      const title = `${head} - ${el.type ? `${typeTitle(el.type)} -` : ""} ${el.mgNm} @${Number(el.bod).toFixed(2)}`;
      return { webSocketId: el.webSocketId, title, promise: promises[i] };
    });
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
    const request = postBetMultiple({
      betMultipleData: list.map((el) => ({
        betOdds: el.sodd,
        webSocketId: el.webSocketId,
        itemCount: el.in,
        seriesValue: el.sn,
        unitStake: Number(el.betAmount),
        oddsChange: setting.oddsChange,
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
    });
    const orders = list.map((el, i) => ({
      webSocketId: el.webSocketId,
      title: `Cược xiên - ${sosLabel(el, el.idx)} @${el.sodd.toFixed(2)}`,
      promise: promises[i],
    }));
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

  const allBetAmount = isSelectSeries
    ? sosList.reduce((sum, el) => sum + Number(el.betAmount) * el.in, 0)
    : betAmountValueList.reduce((sum, el) => sum + Number(el.amountValue), 0);
  const allCanWinAmount = isSelectSeries
    ? sosList.reduce((sum, el) => (el.betAmount ? sum + Number(el.betAmount) * (el.sodd - el.in) : sum), 0)
    : realTimeList.reduce((sum, el) => {
        const amount = betAmountValueList.find((a) => a.betKey === el.betKey)?.amountValue;
        return sum + winAmount(el.odt, amount, el.od);
      }, 0);

  const btnCanSubmit = isSelectSeries
    ? sosList.every((el) => !el.betAmount || Number(el.betAmount) >= Number(el.mi)) && sosList.some((el) => el.betAmount)
    : realTimeList.every((el) => {
        const amount = betAmountValueList.find((a) => a.betKey === el.betKey)?.amountValue;
        return !amount || (Number(amount) >= Number(el.smin) && el.ss === 1);
      }) && betAmountValueList.some((el) => Number(el.amountValue) > 0);

  // 批量金额的限额：最小取各项最大的下限，最大取各项最小的上限
  const singleSmin = realTimeList.reduce((max, el) => (el.smin > max ? el.smin : max), 0);
  const singleSmax = realTimeList.reduce((min, el, i) => (i === 0 || el.smax < min ? el.smax : min), 0);

  const isMultipleList = betList.length > 1;
  const sosLabels = sosList.map((el, i) => `${sosLabel(el, i + 1)} @${el.sodd.toFixed(2)}`);
  const longestSosLabel = sosLabels.reduce((a, b) => (b.length > a.length ? b : a), "");

  const rows = realTimeList.filter(
    (el) => orderStatus === OrderStatus.Initial || isSelectSeries || orderRealTimeList.some((o) => o.betKey === el.betKey),
  );

  return (
    <Sheet visible={visible} onClose={() => s.setVisible(false)}>
      <div className="popup-container-bet">
        {orderStatus === OrderStatus.Initial ? (
          <div className="popup-title">
            <div className="popup-title-container">
              <div className="popup-left-container">
                <span className="popup-left-container-line" />
                <span className="cart-number">{betList.length}</span>
                <span className="popup-left-title">Vé Cược</span>
              </div>
              <div className="popup-right-container">
                <img className="wallet-icon" src={walletBetSvg.src} alt="" />
                <div className="available-amount">{formatFloat(balance)}</div>
              </div>
            </div>
            <div className="bet-tabs">
              {[
                { key: false, title: "Cược Đơn" },
                { key: true, title: "Cược Xiên" },
              ].map((tab) => (
                <div key={tab.title} className="bet-tabs-wrapper">
                  <div className={`bet-tabs-tab${isSelectSeries === tab.key ? " bet-tabs-tab-active" : ""}`} onClick={() => s.setIsSelectSeries(tab.key)}>
                    {tab.title}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="popup-title popup-title-confirm">
            <div className="popup-title-container">
              <div className="popup-left-container">
                <span className="popup-left-container-line" />
                {orderStatus === OrderStatus.Confirm ? (
                  <>
                    <span className="popup-left-confirm">Đang xác nhận</span>
                    <img className="popup-left-loading" src={loadingImg.src} alt="" />
                  </>
                ) : orderStatus === OrderStatus.SubmitError ? (
                  <>
                    <span className="popup-left-order-fail">Gửi đơn thất bại</span>
                    <img className="popup-left-img-order-success" src={orderFailImg.src} alt="" />
                  </>
                ) : (
                  <>
                    <span className="popup-left-order-success">Đã gửi đơn</span>
                    <img className="popup-left-img-order-success" src={orderSuccessImg.src} alt="" />
                  </>
                )}
              </div>
            </div>
            <div className="bet-amount-wrap">
              <BetAmount bet={allBetAmount} win={allCanWinAmount} />
              {isSelectSeries && (
                <div className="bet-amount-wrap-orderList">
                  {orderSosList.map((el, i) => (
                    <div className="bet-amount-wrap-orderList-item" key={i}>
                      <span className="bet-amount-item-mty-left">{sosLabel(el, el.idx ?? i + 1)}</span>
                      <div className="bet-amount-item-mty">
                        <span>@{el.sodd.toFixed(2)}</span>
                        <span>{(Number(el.betAmount) * (el.sodd - el.in)).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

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
