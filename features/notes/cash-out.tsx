"use client";

import toast from "react-hot-toast";
import tipFail from "@/assets/h5/common/svg/fail.svg";
import tipPending from "@/assets/h5/common/svg/pending.svg";
import tipSuccess from "@/assets/h5/common/svg/success.svg";
import { cancelCashOutReserve, cashOutBet, cashOutReserve, queryCashOut } from "./api";
import { useNotesStore } from "./store";
import type { OrderList } from "./types";
import { matchTitle } from "./utils";
import styles from "./cash-out.module.scss";

/**
 * 提前结算 / 预约提前结算 / 取消预约的请求和结果提示，对应 h5 unSettle/index.tsx 里的
 * handleAction、handleCashOut、handleCancelAppoint 以及 handlers.tsx。
 * 提前结算后的状态轮询放在模块里（不随页面卸载停止），与 h5 一样离开页面也会继续查询并提示结果
 */

const errMsg = (e: unknown) => (typeof e === "string" ? e : (e as { msg?: string })?.msg) || undefined;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 提示里的第二行：单关为“比赛, (玩法), 选项”，串关为“Cược xiên 类型 @赔率” */
function orderLine(order: OrderList, withOdds = true) {
  if (order.seriesType === 0) {
    const { matchName, marketName, optionName } = order.orderInfo[0] ?? { matchName: "", marketName: "", optionName: "" };
    return `${matchTitle(matchName)}, (${marketName}), ${optionName}`;
  }
  return `Cược xiên ${order.betType}${withOdds ? ` @${order.odds}` : ""}`;
}

type Kind = "pending" | "success" | "fail";
const ICON: Record<Kind, { src: string }> = { pending: tipPending, success: tipSuccess, fail: tipFail };
const COLOR: Record<Kind, string> = { pending: "#4098D8", success: "#09BB1B", fail: "#D40000" };

/** 圆角白底提示（左边状态图标、右边标题 + 注单），对应 h5 styles.toastTips */
function showTip(kind: Kind, title: string, lines: string[], opts: { id?: string; duration?: number; border?: boolean } = {}) {
  return toast(
    () => (
      <div className={`${styles.toastTips} ${opts.border !== false && kind !== "pending" ? styles[kind] : ""}`}>
        <img className={styles.icon} src={ICON[kind].src} alt="" />
        <span style={{ flex: kind === "pending" ? 1 : undefined }}>
          <p className={styles.title} style={{ color: COLOR[kind] }}>
            {title}
          </p>
          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </span>
      </div>
    ),
    {
      id: opts.id,
      duration: opts.duration,
      className: "fix-toast-container",
      style: { borderRadius: "calc(60 * var(--h5-px))", padding: 0 },
    },
  );
}

// ---- 提前结算（含部分提前结算） ----

type QueueItem = { cashOutId: string; order: OrderList; toastId: string };
const queue: QueueItem[] = [];
let running = false;

/** 依次查询每笔提前结算的结果：0 / 1 处理中（每秒再查），4 / 5 成功，其余失败 */
async function drainQueue() {
  if (running) return;
  running = true;
  while (queue.length) {
    const { cashOutId, order, toastId } = queue[0];
    let status: number | undefined;
    try {
      const res = await queryCashOut([cashOutId]);
      if (!res.code) status = res.data?.at(-1)?.orderStatus;
    } catch {}
    if (status === undefined || [0, 1].includes(status)) {
      await sleep(1000);
      continue;
    }
    queue.shift();
    useNotesStore.getState().removePending(order.thirdOrderNo);
    toast.dismiss(toastId);
    const ok = [4, 5].includes(status);
    showTip(ok ? "success" : "fail", ok ? "THANH TOÁN TRƯỚC THÀNH CÔNG" : "THANH TOÁN TRƯỚC THẤT BẠI", [orderLine(order)]);
    useNotesStore.getState().refresh();
  }
  running = false;
}

/** 提前结算：amount 为输入框里的金额，amt 为每单位返还 */
export async function startCashOut(order: OrderList, amount: number | string, amt: number) {
  try {
    const res = await cashOutBet({
      userName: localStorage.getItem("userName"),
      channelType: 1,
      orderNo: order.thirdOrderNo,
      cashOutAmount: Number(amount),
      unitCashOutPayoutAmount: amt,
      acceptOddsChange: true,
      seriesType: order.seriesType,
    });
    if (res.code || !res.data?.cashOutId) {
      toast.error(res.msg || res.message || "");
      return;
    }
    useNotesStore.getState().addPending(order.thirdOrderNo);
    const toastId = showTip("pending", "THANH TOÁN TRƯỚC ĐANG XỬ LÝ", [orderLine(order)], { duration: 5000 });
    queue.push({ cashOutId: res.data.cashOutId, order, toastId });
    void drainQueue();
  } catch (e) {
    const msg = errMsg(e);
    if (msg) toast.error(msg);
  }
}

// ---- 预约提前结算 ----

/** amount 为投注额，payout 为期望返还；成功后收起面板并刷新列表 */
export async function bookCashOut(order: OrderList, amount: number, payout: number) {
  const toastId = showTip("pending", "HẸN THANH TOÁN TRƯỚC ĐANG XỬ LÝ", [orderLine(order)], { duration: 5000 });
  try {
    const res = await cashOutReserve({ channelType: 1, orderNo: order.thirdOrderNo, cashOutAmount: amount, cashOutPayoutAmount: payout, seriesType: order.seriesType });
    toast.dismiss(toastId);
    if (res.code) {
      toast.error(res.msg || res.message || "");
      return;
    }
    // 与 h5 一致：串关显示“Cược xiên 类型”，单关显示比赛和选项
    showTip("success", "HẸN THANH TOÁN TRƯỚC THÀNH CÔNG", [orderLine(order, false)], { border: true });
    useNotesStore.getState().closePanels();
    useNotesStore.getState().refresh();
  } catch (e) {
    toast.dismiss(toastId);
    const msg = errMsg(e);
    if (msg) toast.error(msg);
  }
}

// ---- 取消预约提前结算 ----

const CANCEL_TITLE: Record<Kind, string> = {
  pending: "HỦY HẸN THANH TOÁN TRƯỚC ĐANG XỬ LÝ",
  success: "HỦY HẸN THANH TOÁN TRƯỚC THÀNH CÔNG",
  fail: "HỦY HẸN THANH TOÁN TRƯỚC THẤT BẠI",
};

/** 取消该注单最近一次预约（同一个提示 id，处理中 → 成功 / 失败） */
export async function cancelReserve(order: OrderList) {
  const tip = (kind: Kind) => showTip(kind, CANCEL_TITLE[kind], [orderLine(order)], { id: "cancel-reserve", duration: 5000 });
  tip("pending");
  const reserveCashOutId = order.cashOutOrders?.at(-1)?.reserveCashOutId;
  let ok = false;
  try {
    if (reserveCashOutId) ok = !(await cancelCashOutReserve({ channelType: 1, reserveCashOutId })).code;
  } catch {}
  tip(ok ? "success" : "fail");
  if (ok) {
    useNotesStore.getState().closePanels();
    useNotesStore.getState().refresh();
  }
}
