"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import toast from "react-hot-toast";
import { busyMessage } from "@/lib/api-error";
import { usePolling } from "@/lib/use-polling";
import type { ApiResult } from "@/lib/types";
import { getUnsettledOrders } from "./api";
import { orderToast } from "../bet-list-parts";
import { onOrderEvent, publishOrderEvent } from "@/domain/sports/order-events";
import { useBetStore } from "@/domain/sports/bet-store";
import { OrderStatus } from "@/domain/sports/bet-types";

type Pending = { webSocketId: string; thirdOrderNo?: string; pid: number; resolve: () => void; reject: () => void };

/**
 * 跟踪已提交订单的结果：结果来自 socket 推送，同时每 5 秒轮询未结算注单兜底。
 * processRef 是当前下单流程的编号，弹窗开关或再次下单后旧流程的结果不再改动弹窗状态（提示照常弹出）
 */
export function useOrderTracking(userName: string | null, processRef: RefObject<number>) {
  const pathname = usePathname();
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
    [processRef],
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
      .catch((e: unknown) => fail(busyMessage(e)));
  }

  return { watch, handleSubmitResult };
}
