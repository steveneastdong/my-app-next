"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { onOrderEvent, publishOrderEvent } from "@/features/betting/order-events";
import { usePolling } from "@/lib/use-polling";
import { getUserName } from "@/lib/session";
import { getCashOutPrice, getOrderList } from "../core/api";
import { bookCashOut, cancelReserve, startCashOut } from "./cash-out";
import { CancelButton, CenterAlert, LoadMore, NoData, SubmitButton } from "../shared/common";
import { ParlayCard, SingleCard, type CardActions, type PreDetail } from "./order-cards";
import { useNotesStore } from "../core/store";
import type { CashOutPrice, OrderList } from "../core/types";
import { calculateStake, formatFloat, getOriginalInputAmount, getRealBetAmount, rebate } from "../core/utils";
import styles from "./unsettled.module.scss";

const PAGE_SIZE = 50;
const EMPTY_PRICE: CashOutPrice = { amt: undefined, pmis: 0, smis: 0 };

/** 一行注单和它的提前结算报价；sig 为两者的内容签名，轮询结果没变时卡片不重新渲染 */
type Row = { item: OrderList; price: CashOutPrice; sig: string };

type Confirm = { order: OrderList; price: CashOutPrice; values: number; realValues: number; reFound: string };

/** 同一时间只会有一个弹窗 */
type Dialog =
  | { kind: "settle"; confirm: Confirm }
  | { kind: "reserve"; confirm: Confirm }
  /** 已有预约时提前结算：先确认取消预约 */
  | { kind: "replaceBooked"; confirm: Confirm }
  | { kind: "detail"; detail: PreDetail }
  | { kind: "cancelReserve"; order: OrderList };

/**
 * 报价按单号对应到注单；只有报价都不带单号时才按顺序对应，
 * 否则缺报价的注单不显示提前结算（避免把别的注单的报价安到这一单上）
 */
function matchPrices(list: OrderList[], pr: CashOutPrice[]) {
  if (pr.every((p) => !p.oid)) return list.map((_, i) => pr[i] ?? EMPTY_PRICE);
  const byOrder = new Map(pr.map((p) => [p.oid, p]));
  return list.map((el) => byOrder.get(el.thirdOrderNo) ?? EMPTY_PRICE);
}

const OrderCard = memo(
  function OrderCard({ row, maxTimes, pending, actions }: { row: Row; maxTimes: number; pending: boolean; actions: CardActions }) {
    const props = { item: row.item, price: row.price, maxTimes, pending, actions };
    return row.item.seriesType === 0 ? <SingleCard {...props} /> : <ParlayCard {...props} />;
  },
  (a, b) => a.row.sig === b.row.sig && a.maxTimes === b.maxTimes && a.pending === b.pending && a.actions === b.actions,
);

/**
 * 未结算注单，对应 h5 notes/component/sports/unSettle：
 * - 每 5 秒刷新列表和提前结算报价，收到订单推送时立即刷新
 * - 提前结算 / 部分提前结算 / 预约 / 取消预约的确认弹窗
 * h5 的“加载更多”实际不会触发（hasMore 始终为 false），这里改为滚到底时多取一页（加大条数重新拉取）
 */
export function Unsettled() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [maxTimes, setMaxTimes] = useState(0);
  const [pages, setPages] = useState(1);
  const pending = useNotesStore((s) => s.pending);
  const refreshSeq = useNotesStore((s) => s.refreshSeq);
  const setCount = useNotesStore((s) => s.setCount);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const size = useRef(PAGE_SIZE);
  /** 最近一次成功取到的报价，报价接口失败时沿用 */
  const lastPrices = useRef<{ byOrder: Map<string, CashOutPrice>; mxc: number }>({ byOrder: new Map(), mxc: 0 });

  const load = async () => {
    const userName = getUserName();
    if (!userName) return false;
    const res = await getOrderList({ data: { isSettled: false, currencyId: 1000, userName }, current: 1, size: size.current });
    if (res.code || !res.data) return false;
    const { list = [], sts, pages: total } = res.data;
    let prices: CashOutPrice[] | null = null;
    let mxc = 0;
    if (list.length) {
      try {
        const price = await getCashOutPrice(list.map((el) => el.thirdOrderNo));
        if (!price.code && price.data) {
          mxc = price.data.mxc;
          prices = matchPrices(list, price.data.pr ?? []);
        }
      } catch {}
    } else {
      prices = [];
    }
    const fresh = prices;
    let rowPrices: CashOutPrice[];
    if (fresh) {
      rowPrices = fresh;
      lastPrices.current = { byOrder: new Map(list.map((el, i) => [el.thirdOrderNo, fresh[i]])), mxc };
    } else {
      // 报价接口失败：同一注单沿用上次成功取到的报价（下次轮询会重新取），新注单暂不显示提前结算
      rowPrices = list.map((el) => lastPrices.current.byOrder.get(el.thirdOrderNo) ?? EMPTY_PRICE);
      mxc = lastPrices.current.mxc;
    }
    setRows(list.map((item, i) => {
      const price = rowPrices[i] ?? EMPTY_PRICE;
      return { item, price, sig: JSON.stringify([item, price]) };
    }));
    setMaxTimes(mxc);
    setPages(total || 1);
    setCount(sts?.[0]?.ct ?? 0);
    // 把订单状态同步给投注单（投注单上处理中的订单据此出结果），对应 h5 在 current === 1 时的 PubSub
    list.forEach((el) => publishOrderEvent({ webSocketId: "", thirdOrderNo: el.thirdOrderNo, betStatus: el.betStatus }));
    return true;
  };

  const runNow = usePolling(load, 5000);

  // 首次进入、点刷新、提前结算有结果时立即刷新
  useEffect(() => {
    void runNow();
  }, [runNow, refreshSeq]);

  // 订单推送（下单结果）到达时刷新
  useEffect(() => onOrderEvent((e) => e.webSocketId !== "" && void runNow()), [runNow]);

  // 卡片上的操作只是打开对应弹窗，保持引用不变，卡片才能跳过重新渲染
  const actions = useMemo<CardActions>(
    () => ({
      preSettle: ({ order, price, preValue, book }) => {
        const betMount = preValue || Number(calculateStake(order.betAmount, order));
        const values = preValue ? betMount : getOriginalInputAmount(order, betMount);
        const confirm = { order, price, values, realValues: preValue ? getRealBetAmount(order, betMount) : betMount, reFound: rebate(values, price.amt) };
        setDialog({ kind: book ? "replaceBooked" : "settle", confirm });
      },
      reserve: ({ order, price, appointPre, appointVal }) =>
        setDialog({ kind: "reserve", confirm: { order, price, values: appointPre, realValues: getRealBetAmount(order, appointPre), reFound: String(appointVal) } }),
      cancelReserve: (order) => setDialog({ kind: "cancelReserve", order }),
      showDetail: (detail) => setDialog({ kind: "detail", detail }),
    }),
    [],
  );

  /** 防止连点（h5 用 debounce leading 1 秒） */
  const busy = useRef(false);
  const once = (fn: () => Promise<void>) => () => {
    if (busy.current) return;
    busy.current = true;
    void fn().finally(() => setTimeout(() => (busy.current = false), 1000));
  };

  if (rows === null) return <div className={styles.unSettleCon} />;

  return (
    <div className={styles.unSettleCon}>
      {rows.length > 0 ? (
        <>
          <ul className={styles.scrollerWrapper}>
            {rows.map((row) => (
              <OrderCard key={row.item.orderNo} row={row} maxTimes={maxTimes} pending={pending.includes(row.item.thirdOrderNo)} actions={actions} />
            ))}
          </ul>
          <LoadMore
            hasMore={pages > 1}
            version={rows.length}
            loadMore={async () => {
              size.current += PAGE_SIZE;
              await runNow();
            }}
          />
        </>
      ) : (
        <NoData />
      )}

      {dialog?.kind === "settle" && (
        <ConfirmDialog
          title="THANH TOÁN TRƯỚC"
          subTitle={
            <>
              <i>Cược này sẽ được thanh toán ngay lập tức và kết quả</i>
              <br />
              <i>cuối cùng liên quan đến cược này sẽ không ảnh hưởng</i>
              <br />
              đến số tiền trả về tài khoản, bao gồm tiền đặt cược.
            </>
          }
          labels={["Tiền cược:", "Tiền hoàn trả:"]}
          confirm={dialog.confirm}
          onConfirm={once(async () => {
            const { order, values, price } = dialog.confirm;
            close();
            await startCashOut(order, values, price.amt ?? 0);
          })}
          onCancel={close}
        />
      )}

      {dialog?.kind === "reserve" && (
        <ConfirmDialog
          title="HẸN THANH TOÁN TRƯỚC"
          subTitle={
            <>
              Hệ thống sẽ tự động  kết toán khi đạt số tiền cược và
              <br />
              tiền thắng do bạn cài đặt. Kết quả cuối cùng liên quan
              <br />
              đến cược này sẽ không ảnh hưởng đến số tiền trả về tài
              <br />
              khoản, bao gồm tiền đặt cược.
            </>
          }
          labels={["Tiền cược", "Tiền hoàn trả"]}
          confirm={dialog.confirm}
          onConfirm={once(async () => {
            const { order, values, reFound } = dialog.confirm;
            close();
            await bookCashOut(order, values, Number(reFound));
          })}
          onCancel={close}
        />
      )}

      {dialog?.kind === "replaceBooked" && (
        <CancelReserveAlert
          text={
            <>
              Đơn cược hẹn thanh toán trước ban đầu sẽ tự
              <br /> động hủy bỏ, Quý hội viên có đồng ý thực hiện
              <br /> Thanh toán trước?
            </>
          }
          onAgree={() => setDialog({ kind: "settle", confirm: dialog.confirm })}
          onCancel={close}
        />
      )}

      {dialog?.kind === "cancelReserve" && (
        <CancelReserveAlert
          text={
            <>
              Quý hội viên đang thực hiện hủy đơn cược hẹn
              <br /> thanh toán trước này.
            </>
          }
          onAgree={once(async () => {
            await cancelReserve(dialog.order);
            close();
          })}
          onCancel={close}
        />
      )}

      {dialog?.kind === "detail" && <CashOutDetail detail={dialog.detail} onClose={close} />}
    </div>
  );
}

/** 提前结算 / 预约提前结算的确认弹窗：标题、说明、投注额和返还 */
function ConfirmDialog({
  title,
  subTitle,
  labels,
  confirm,
  onConfirm,
  onCancel,
}: {
  title: string;
  subTitle: ReactNode;
  labels: [string, string];
  confirm: Confirm;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <CenterAlert visible className={styles.earlySettle}>
      <div className={styles.earlyPanel}>
        <div className={styles.head}>
          <div className={styles.title}>{title}</div>
          <div className={styles.subTitle}>{subTitle}</div>
        </div>
        <div className={styles.content}>
          <div className={styles.contentItem}>
            <span>{labels[0]}</span>
            <span>{formatFloat(confirm.realValues)}</span>
          </div>
          <div className={styles.contentItem}>
            <span>{labels[1]}</span>
            <span>{formatFloat(Number(confirm.reFound))}</span>
          </div>
        </div>
        <div className={styles.btnArea}>
          <SubmitButton text="XÁC NHẬN" onClick={onConfirm} />
          <CancelButton text="HỦY" onClick={onCancel} />
        </div>
      </div>
    </CenterAlert>
  );
}

/** 取消预约相关的确认（主动取消预约、提前结算前取消已有预约） */
function CancelReserveAlert({ text, onAgree, onCancel }: { text: ReactNode; onAgree: () => void; onCancel: () => void }) {
  return (
    <CenterAlert visible>
      <div className={styles.cancelAlert}>
        <p className={styles.title}>HỦY HẸN THANH TOÁN TRƯỚC</p>
        <span className={styles.content}>{text}</span>
        <div className={styles.btnCon}>
          <SubmitButton text="ĐỒNG Ý" onClick={onAgree} />
          <CancelButton text="HỦY" onClick={onCancel} />
        </div>
      </div>
    </CenterAlert>
  );
}

/** 提前结算明细 */
function CashOutDetail({ detail, onClose }: { detail: PreDetail; onClose: () => void }) {
  return (
    <CenterAlert visible onClose={onClose}>
      <div className={styles.preSettleDetail}>
        <ul className={styles.detail}>
          <li className={styles.item}>
            <p>Tiền cược thanh toán trước:</p>
            <p>{formatFloat(detail.cashOutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền hoàn trả thanh toán trước:</p>
            <p>{formatFloat(detail.cashOutPayoutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Số lần thanh toán trước còn lại:</p>
            <p>{detail.leftTimes}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền cược ban đầu:</p>
            <p>{formatFloat(detail.betAmount)}</p>
          </li>
        </ul>
      </div>
    </CenterAlert>
  );
}
