"use client";

import { useEffect } from "react";
import type { Socket } from "socket.io-client";

/** 订单结果：betStatus 4 成功，2 / 3 失败 */
export type OrderEvent = { webSocketId?: string; thirdOrderNo?: string; betStatus: number };

const listeners = new Set<(e: OrderEvent) => void>();

export function onOrderEvent(cb: (e: OrderEvent) => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** 推送和轮询拿到的订单结果都从这里分发，对应 h5 的 PubSub SOCKET_ORDER_EVENT */
export const publishOrderEvent = (e: OrderEvent) => listeners.forEach((cb) => cb(e));

const SOCKET_URL = process.env.NEXT_PUBLIC_WEBSOCKET_URL;
/** h5 连接时订阅的事件（直播、充值等），订单结果会额外推到 socket.id 频道 */
const EVENT_NAMES = ["liveEvent", "member_deposit", "SUCCEED_RECHARGE", "LIVE_STATUS_NOTIFY"];

/**
 * 登录后连接 socket.io，接收订单结果推送，对应 h5 auth-context 的 initWebSocket。
 * 目前只处理订单事件（其他事件对应的模块还没迁移）；没配置地址或连不上时，投注单靠轮询拿结果
 */
export function useOrderSocket(token: string | null) {
  useEffect(() => {
    if (!token || !SOCKET_URL) return;
    let socket: Socket | null = null;
    let closed = false;

    void import("socket.io-client").then(({ io }) => {
      if (closed) return;
      socket = io(SOCKET_URL, {
        query: { platform: "member", eventNames: EVENT_NAMES, token },
        transports: ["websocket"],
        reconnection: true,
        // 弱网时避免频繁重连
        reconnectionDelayMax: 30_000,
      });
      const s = socket;
      s.on("connect", () => {
        if (!s.id) return;
        s.off(s.id);
        s.on(s.id, (msg: { type?: string; name?: string; data?: OrderEvent }) => {
          if (msg?.type === "MESSAGE" && msg.name === "orderEvent" && msg.data) publishOrderEvent(msg.data);
        });
      });
    });

    return () => {
      closed = true;
      socket?.disconnect();
    };
  }, [token]);
}
