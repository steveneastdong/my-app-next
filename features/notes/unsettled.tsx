"use client";

import { useEffect, useRef, useState } from "react";
import { onOrderEvent, publishOrderEvent } from "@/features/betting/order-events";
import { usePolling } from "@/features/sports/polling";
import { getCashOutPrice, getOrderList } from "./api";
import { bookCashOut, cancelReserve, startCashOut } from "./cash-out";
import { CancelButton, CenterAlert, LoadMore, NoData, SubmitButton } from "./common";
import { ParlayCard, SingleCard, type CardActions, type PreDetail } from "./order-cards";
import { useNotesStore } from "./store";
import type { CashOutPrice, OrderList } from "./types";
import { calculateStake, formatFloat, getOriginalInputAmount, getRealBetAmount, rebate } from "./utils";
import styles from "./unsettled.module.scss";

const PAGE_SIZE = 50;
const EMPTY_PRICE: CashOutPrice = { amt: undefined, pmis: 0, smis: 0 };

type Confirm = { order: OrderList; price: CashOutPrice; values: number; realValues: number; reFound: string };

/**
 * 未结算注单，对应 h5 notes/component/sports/unSettle：
 * - 每 5 秒刷新列表和提前结算报价，收到订单推送时立即刷新
 * - 提前结算 / 部分提前结算 / 预约 / 取消预约的确认弹窗
 * h5 的“加载更多”实际不会触发（hasMore 始终为 false），这里改为滚到底时多取一页
 */
export function Unsettled({ refreshKey }: { refreshKey: number }) {
  const [list, setList] = useState<OrderList[] | null>(null);
  const [prices, setPrices] = useState<CashOutPrice[]>([]);
  const [maxTimes, setMaxTimes] = useState(0);
  const [size, setSize] = useState(PAGE_SIZE);
  const [pages, setPages] = useState(1);
  const pending = useNotesStore((s) => s.pending);
  const refreshSeq = useNotesStore((s) => s.refreshSeq);
  const setCount = useNotesStore((s) => s.setCount);

  // 弹窗：提前结算确认、预约确认、已有预约时先确认取消、提前结算详情、取消预约确认
  const [settleConfirm, setSettleConfirm] = useState<Confirm | null>(null);
  const [reserveConfirm, setReserveConfirm] = useState<Confirm | null>(null);
  const [replaceBooked, setReplaceBooked] = useState<Confirm | null>(null);
  const [detail, setDetail] = useState<PreDetail | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderList | null>(null);
  const busy = useRef(false);

  const sizeRef = useRef(size);
  useEffect(() => {
    sizeRef.current = size;
  }, [size]);

  const load = async () => {
    const userName = localStorage.getItem("userName");
    if (!userName) return false;
    const res = await getOrderList({ data: { isSettled: false, currencyId: 1000, userName }, current: 1, size: sizeRef.current });
    if (res.code || !res.data) return false;
    const { list: rows = [], sts, pages: total } = res.data;
    let nextPrices: CashOutPrice[] = [];
    let mxc = 0;
    if (rows.length) {
      try {
        const price = await getCashOutPrice(rows.map((el) => el.thirdOrderNo));
        if (!price.code && price.data) {
          mxc = price.data.mxc;
          const pr = price.data.pr ?? [];
          // 报价按单号对应（没有单号时按顺序）
          nextPrices = rows.map((el, i) => pr.find((p) => p.oid === el.thirdOrderNo) ?? pr[i] ?? EMPTY_PRICE);
        }
      } catch {}
    }
    setList(rows);
    setPrices(nextPrices);
    setMaxTimes(mxc);
    setPages(total || 1);
    setCount(sts?.[0]?.ct ?? 0);
    // 把订单状态同步给投注单（投注单上处理中的订单据此出结果），对应 h5 在 current === 1 时的 PubSub
    rows.forEach((el) => publishOrderEvent({ webSocketId: "", thirdOrderNo: el.thirdOrderNo, betStatus: el.betStatus }));
    return true;
  };

  const runNow = usePolling(load, 5000);

  // 首次进入、点刷新、提前结算有结果、加载更多时立即刷新
  useEffect(() => {
    void runNow();
  }, [runNow, refreshKey, refreshSeq, size]);

  // 订单推送（下单结果）到达时刷新
  useEffect(() => onOrderEvent((e) => e.webSocketId !== "" && void runNow()), [runNow]);

  const actions: CardActions = {
    preSettle: ({ order, price, preValue, book }) => {
      const betMount = preValue || Number(calculateStake(order.betAmount, order));
      const values = preValue ? betMount : getOriginalInputAmount(order, betMount);
      const confirm = { order, price, values, realValues: preValue ? getRealBetAmount(order, betMount) : betMount, reFound: rebate(values, price.amt) };
      if (book) setReplaceBooked(confirm);
      else setSettleConfirm(confirm);
    },
    reserve: ({ order, price, appointPre, appointVal }) =>
      setReserveConfirm({ order, price, values: appointPre, realValues: getRealBetAmount(order, appointPre), reFound: String(appointVal) }),
    cancelReserve: (order) => setCancelTarget(order),
    showDetail: setDetail,
  };

  /** 防止连点（h5 用 debounce leading 1 秒） */
  const once = (fn: () => Promise<void>) => () => {
    if (busy.current) return;
    busy.current = true;
    void fn().finally(() => setTimeout(() => (busy.current = false), 1000));
  };

  if (list === null) return <div className={styles.unSettleCon} />;

  return (
    <div className={styles.unSettleCon}>
      {list.length > 0 ? (
        <>
          <ul className={styles.scrollerWrapper}>
            {list.map((row, i) => {
              const props = { item: row, price: prices[i] ?? EMPTY_PRICE, maxTimes, pending: pending.includes(row.thirdOrderNo), actions };
              return row.seriesType === 0 ? <SingleCard key={row.orderNo} {...props} /> : <ParlayCard key={row.orderNo} {...props} />;
            })}
          </ul>
          <LoadMore hasMore={pages > 1} loadMore={async () => setSize((s) => s + PAGE_SIZE)} />
        </>
      ) : (
        <NoData />
      )}

      {/* 提前结算 */}
      <CenterAlert visible={!!settleConfirm} className={styles.earlySettle}>
        {settleConfirm && (
          <div className={styles.earlyPanel}>
            <div className={styles.head}>
              <div className={styles.title}>THANH TOÁN TRƯỚC</div>
              <div className={styles.subTitle}>
                <i>Cược này sẽ được thanh toán ngay lập tức và kết quả</i>
                <br />
                <i>cuối cùng liên quan đến cược này sẽ không ảnh hưởng</i>
                <br />
                đến số tiền trả về tài khoản, bao gồm tiền đặt cược.
              </div>
            </div>
            <div className={styles.content}>
              <div className={styles.contentItem}>
                <span>Tiền cược:</span>
                <span>{formatFloat(settleConfirm.realValues)}</span>
              </div>
              <div className={styles.contentItem}>
                <span>Tiền hoàn trả:</span>
                <span>{formatFloat(Number(settleConfirm.reFound))}</span>
              </div>
            </div>
            <div className={styles.btnArea}>
              <SubmitButton
                text="XÁC NHẬN"
                onClick={once(async () => {
                  const { order, values, price } = settleConfirm;
                  setSettleConfirm(null);
                  await startCashOut(order, values, price.amt ?? 0);
                })}
              />
              <CancelButton text="HỦY" onClick={() => setSettleConfirm(null)} />
            </div>
          </div>
        )}
      </CenterAlert>

      {/* 预约提前结算 */}
      <CenterAlert visible={!!reserveConfirm} className={styles.earlySettle}>
        {reserveConfirm && (
          <div className={styles.earlyPanel}>
            <div className={styles.head}>
              <div className={styles.title}>HẸN THANH TOÁN TRƯỚC</div>
              <div className={styles.subTitle}>
                Hệ thống sẽ tự động  kết toán khi đạt số tiền cược và
                <br />
                tiền thắng do bạn cài đặt. Kết quả cuối cùng liên quan
                <br />
                đến cược này sẽ không ảnh hưởng đến số tiền trả về tài
                <br />
                khoản, bao gồm tiền đặt cược.
              </div>
            </div>
            <div className={styles.content}>
              <div className={styles.contentItem}>
                <span>Tiền cược</span>
                <span>{formatFloat(reserveConfirm.realValues)}</span>
              </div>
              <div className={styles.contentItem}>
                <span>Tiền hoàn trả</span>
                <span>{formatFloat(Number(reserveConfirm.reFound))}</span>
              </div>
            </div>
            <div className={styles.btnArea}>
              <SubmitButton
                text="XÁC NHẬN"
                onClick={once(async () => {
                  const { order, values, reFound } = reserveConfirm;
                  setReserveConfirm(null);
                  await bookCashOut(order, values, Number(reFound));
                })}
              />
              <CancelButton text="HỦY" onClick={() => setReserveConfirm(null)} />
            </div>
          </div>
        )}
      </CenterAlert>

      {/* 已有预约时提前结算：预约会被取消 */}
      <CenterAlert visible={!!replaceBooked}>
        <div className={styles.cancelAlert}>
          <p className={styles.title}>HỦY HẸN THANH TOÁN TRƯỚC</p>
          <span className={styles.content}>
            Đơn cược hẹn thanh toán trước ban đầu sẽ tự
            <br /> động hủy bỏ, Quý hội viên có đồng ý thực hiện
            <br /> Thanh toán trước?
          </span>
          <div className={styles.btnCon}>
            <SubmitButton
              text="ĐỒNG Ý"
              onClick={() => {
                setSettleConfirm(replaceBooked);
                setReplaceBooked(null);
              }}
            />
            <CancelButton text="HỦY" onClick={() => setReplaceBooked(null)} />
          </div>
        </div>
      </CenterAlert>

      {/* 提前结算详情 */}
      <CenterAlert visible={!!detail} onClose={() => setDetail(null)}>
        <div className={styles.preSettleDetail}>
          <ul className={styles.detail}>
            <li className={styles.item}>
              <p>Tiền cược thanh toán trước:</p>
              <p>{formatFloat(detail?.cashOutAmount ?? 0)}</p>
            </li>
            <li className={styles.item}>
              <p>Tiền hoàn trả thanh toán trước:</p>
              <p>{formatFloat(detail?.cashOutPayoutAmount ?? 0)}</p>
            </li>
            <li className={styles.item}>
              <p>Số lần thanh toán trước còn lại:</p>
              <p>{detail?.leftTimes ?? 0}</p>
            </li>
            <li className={styles.item}>
              <p>Tiền cược ban đầu:</p>
              <p>{formatFloat(detail?.betAmount ?? 0)}</p>
            </li>
          </ul>
        </div>
      </CenterAlert>

      {/* 取消预约 */}
      <CenterAlert visible={!!cancelTarget}>
        <div className={styles.cancelAlert}>
          <p className={styles.title}>HỦY HẸN THANH TOÁN TRƯỚC</p>
          <span className={styles.content}>
            Quý hội viên đang thực hiện hủy đơn cược hẹn
            <br /> thanh toán trước này.
          </span>
          <div className={styles.btnCon}>
            <SubmitButton
              text="ĐỒNG Ý"
              onClick={once(async () => {
                const order = cancelTarget;
                if (!order) return;
                await cancelReserve(order);
                setCancelTarget(null);
              })}
            />
            <CancelButton text="HỦY" onClick={() => setCancelTarget(null)} />
          </div>
        </div>
      </CenterAlert>
    </div>
  );
}
