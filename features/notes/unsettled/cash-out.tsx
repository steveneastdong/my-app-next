"use client";

import toast from "react-hot-toast";
import tipFail from "@/assets/h5/common/svg/fail.svg";
import tipPending from "@/assets/h5/common/svg/pending.svg";
import tipSuccess from "@/assets/h5/common/svg/success.svg";
import { getUserName } from "@/lib/session";
import { cancelCashOutReserve, cashOutBet, cashOutReserve, queryCashOut } from "../core/api";
import { useNotesStore } from "../core/store";
import type { OrderList } from "../core/types";
import { matchTitle } from "../core/utils";
import styles from "./cash-out.module.scss";

/**
 * 提前结算 / 预约提前结算 / 取消预约的请求和结果提示，对应 h5 unSettle/index.tsx 里的
 * handleAction、handleCashOut、handleCancelAppoint 以及 handlers.tsx。
 * 提前结算后的状态轮询放在模块里（不随页面卸载停止），与 h5 一样离开页面也会继续查询并提示结果
 */

const errMsg = (e: unknown) => (typeof e === "string" ? e : (e as { msg?: string })?.msg) || undefined;

/** 登录已失效（request.ts 已弹出登出提示或静默跳转），不再另外提示 */
const isSessionEnded = (e: unknown) => (e as { name?: string })?.name === "logout" || (e as { code?: number })?.code === 100000;

/** 请求没拿到明确结果（断网、超时、HTTP 错误）时的提示：服务器可能已受理，提醒用户核对注单 */
const UNKNOWN_MSG = "Kết nối không ổn định, vui lòng kiểm tra lại đơn cược";

/** 失败提示：优先用服务器 / 异常里的文案，没有时用兜底文案；登录失效时不提示 */
function toastFailure(e: unknown, fallback = UNKNOWN_MSG) {
  if (isSessionEnded(e)) return;
  toast.error(errMsg(e) ?? fallback);
}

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

type QueueItem = { cashOutId: string; order: OrderList; toastId: string; startedAt: number };
const queue: QueueItem[] = [];
let running = false;

/** 单笔提前结算最多查询多久，超时后按“结果未确定”处理，避免一直显示处理中、堵住后面的查询 */
const QUERY_TIMEOUT = 60_000;

/** 结束一笔查询：移除处理中状态、换成结果提示、刷新列表 */
function finish({ order, toastId }: QueueItem, tip: () => void) {
  queue.shift();
  useNotesStore.getState().removePending(order.thirdOrderNo);
  toast.dismiss(toastId);
  tip();
  useNotesStore.getState().refresh();
}

/** 依次查询每笔提前结算的结果：0 / 1 处理中（每秒再查），4 / 5 成功，其余失败；查询出错时重试直到超时 */
async function drainQueue() {
  if (running) return;
  running = true;
  while (queue.length) {
    const item = queue[0];
    let status: number | undefined;
    try {
      const res = await queryCashOut([item.cashOutId]);
      if (!res.code) status = res.data?.at(-1)?.orderStatus;
    } catch (e) {
      // 登录失效：停止查询，清掉所有处理中的状态
      if (isSessionEnded(e)) {
        queue.splice(0).forEach(({ order, toastId }) => {
          useNotesStore.getState().removePending(order.thirdOrderNo);
          toast.dismiss(toastId);
        });
        break;
      }
    }
    if (status === undefined || [0, 1].includes(status)) {
      if (Date.now() - item.startedAt < QUERY_TIMEOUT) {
        await sleep(1000);
        continue;
      }
      finish(item, () => showTip("pending", "KẾT QUẢ THANH TOÁN TRƯỚC CHƯA XÁC ĐỊNH", [orderLine(item.order), "Vui lòng làm mới để xem trạng thái mới nhất"]));
      continue;
    }
    const ok = [4, 5].includes(status);
    finish(item, () => showTip(ok ? "success" : "fail", ok ? "THANH TOÁN TRƯỚC THÀNH CÔNG" : "THANH TOÁN TRƯỚC THẤT BẠI", [orderLine(item.order)]));
  }
  running = false;
}

/** 提前结算：amount 为输入框里的金额，amt 为每单位返还 */
export async function startCashOut(order: OrderList, amount: number | string, amt: number) {
  try {
    const res = await cashOutBet({
      userName: getUserName(),
      channelType: 1,
      orderNo: order.thirdOrderNo,
      cashOutAmount: Number(amount),
      unitCashOutPayoutAmount: amt,
      acceptOddsChange: true,
      seriesType: order.seriesType,
    });
    if (res.code) {
      toast.error(res.msg || res.message || "Thanh toán trước thất bại");
      return;
    }
    if (!res.data?.cashOutId) {
      // 接口返回成功却没有单号：无法查询结果，提示用户核对并刷新列表
      toast.error(UNKNOWN_MSG);
      useNotesStore.getState().refresh();
      return;
    }
    useNotesStore.getState().addPending(order.thirdOrderNo);
    const toastId = showTip("pending", "THANH TOÁN TRƯỚC ĐANG XỬ LÝ", [orderLine(order)], { duration: 5000 });
    queue.push({ cashOutId: res.data.cashOutId, order, toastId, startedAt: Date.now() });
    void drainQueue();
  } catch (e) {
    toastFailure(e);
    // 超时等情况服务器可能已受理，刷新拿到真实状态
    useNotesStore.getState().refresh();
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
      toast.error(res.msg || res.message || "Hẹn thanh toán trước thất bại");
      return;
    }
    // 与 h5 一致：串关显示“Cược xiên 类型”，单关显示比赛和选项
    showTip("success", "HẸN THANH TOÁN TRƯỚC THÀNH CÔNG", [orderLine(order, false)], { border: true });
    useNotesStore.getState().closePanels();
    useNotesStore.getState().refresh();
  } catch (e) {
    toast.dismiss(toastId);
    toastFailure(e);
    useNotesStore.getState().refresh();
  }
}

// ---- 取消预约提前结算 ----

const CANCEL_TITLE: Record<Kind, string> = {
  pending: "HỦY HẸN THANH TOÁN TRƯỚC ĐANG XỬ LÝ",
  success: "HỦY HẸN THANH TOÁN TRƯỚC THÀNH CÔNG",
  fail: "HỦY HẸN THANH TOÁN TRƯỚC THẤT BẠI",
};

/** 取消该注单最近一次预约（同一个提示 id，处理中 → 成功 / 失败，失败时附上原因）；结束后都刷新列表 */
export async function cancelReserve(order: OrderList) {
  const tip = (kind: Kind, reason?: string) =>
    showTip(kind, CANCEL_TITLE[kind], reason ? [orderLine(order), reason] : [orderLine(order)], { id: "cancel-reserve", duration: 5000 });
  tip("pending");
  const reserveCashOutId = order.cashOutOrders?.at(-1)?.reserveCashOutId;
  let ok = false;
  let reason: string | undefined;
  try {
    if (!reserveCashOutId) {
      reason = "Không tìm thấy đơn hẹn thanh toán trước";
    } else {
      const res = await cancelCashOutReserve({ channelType: 1, reserveCashOutId });
      ok = !res.code;
      if (!ok) reason = res.msg || res.message;
    }
  } catch (e) {
    if (isSessionEnded(e)) return void toast.dismiss("cancel-reserve");
    reason = errMsg(e) ?? UNKNOWN_MSG;
  }
  tip(ok ? "success" : "fail", reason);
  if (ok) useNotesStore.getState().closePanels();
  useNotesStore.getState().refresh();
}
