"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import starSvg from "@/assets/h5/sports/svg/star.svg";
import starUnSubscribeSvg from "@/assets/h5/sports/svg/star-unSubscribe.svg";
import { useSession } from "@/lib/h5/session";
import { postMatchSubscribe } from "./api";
import { showByMatchStatus } from "./constants";
import { useSports } from "./store";
import type { MatchItem } from "./types";
import { formatBeginTime } from "./utils";

const noopSubscribe = () => () => {};

/** 服务端渲染和水合阶段为 false，之后为 true（与时区、当前时间相关的内容等到这之后再显示） */
export const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 比赛计时，对应 h5 hooks/useMatchTimer：
 * 进行中的比赛按接口给的秒数每秒走表（篮球、冰球等倒计时），未开赛显示开赛时间。
 */
export function useMatchTimer(item: MatchItem) {
  const periods = useSports((s) => s.language?.matchPeriod);
  const hydrated = useHydrated();
  const { play } = showByMatchStatus(item.ms);
  const mc = item.mc;
  const second = mc?.s;
  const countDown = [2, 3, 178, 6].includes(item.sid);
  const running = !!(play && second && mc?.r);
  // 以拿到数据的时刻为起点计算走了多少秒；比赛时钟变化时重新开始
  const [tick, setTick] = useState({ key: "", elapsed: 0 });
  const key = `${second}-${mc?.pe}-${mc?.r}`;
  const elapsed = tick.key === key ? tick.elapsed : 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setTick((t) => (t.key === key ? { key, elapsed: t.elapsed + 1 } : { key, elapsed: 1 }));
    }, 1000);
    return () => clearInterval(timer);
  }, [running, key]);

  if (!play) return { matchPeriod: "", matchTime: hydrated ? formatBeginTime(item.bt) : "" };

  let time = "";
  if (second != null && !Number.isNaN(second)) {
    const total = countDown ? Math.max(0, second - elapsed) : second + elapsed;
    time = `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }
  return { matchPeriod: (mc?.pe != null && periods?.[mc.pe]) || "", matchTime: time };
}

/** 关注 / 取消关注，未登录跳登录页；成功后立即刷新统计和列表 */
export function useToggleSubscribe() {
  const router = useRouter();
  const { isLogin } = useSession();
  const refetchNow = useSports((s) => s.refetchNow);

  return async (e: React.MouseEvent, item: MatchItem, type: number) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isLogin) {
      router.push("/login");
      return;
    }
    const next = !item.subscribe;
    try {
      await postMatchSubscribe({ matchId: item.id, sportId: item.sid, isSubscribe: next, type, userName: localStorage.getItem("userName") });
    } catch {}
    refetchNow();
    toast(
      <div className={next ? "dialog-success dialog-success-subscribe" : "dialog-success dialog-success-unsubscribe"}>
        <div className="iconStarSvg">
          <img src={(next ? starSvg : starUnSubscribeSvg).src} alt="" />
        </div>
        <span className="succsss-dialog-text">{next ? "THÊM THÀNH CÔNG" : "HỦY YÊU THÍCH"}</span>
      </div>,
      { className: "fix-toast-container", style: { margin: 0, padding: 0 }, duration: 3000, icon: null },
    );
  };
}

/** 点赔率：未登录去登录页；已登录暂时提示（投注单在下一个模块迁移） */
export function useAddBet() {
  const router = useRouter();
  return () => {
    if (localStorage.getItem("userName") === null) {
      router.push("/login");
      return;
    }
    toast("Tính năng đặt cược sắp ra mắt");
  };
}
