"use client";

import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/hooks";
import { COUNTDOWN_SIDS, showByMatchStatus } from "@/lib/sports/constants";
import { useSports } from "../core/store";
import type { MatchItem } from "@/lib/sports/types";
import { formatBeginTime } from "@/lib/sports/utils";

/**
 * 全页共用的秒表：所有正在走表的比赛订阅同一个 1 秒定时器。
 * 各场比赛的更新在同一次定时器回调里发出，React 会合并成一次渲染（而不是每场比赛各自渲染一次）
 */
const secondListeners = new Set<() => void>();
let secondTimer: ReturnType<typeof setInterval> | undefined;

function onEverySecond(listener: () => void) {
  secondListeners.add(listener);
  secondTimer ??= setInterval(() => secondListeners.forEach((l) => l()), 1000);
  return () => {
    secondListeners.delete(listener);
    if (secondListeners.size === 0) {
      clearInterval(secondTimer);
      secondTimer = undefined;
    }
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 比赛走表的核心：second 为接口给的秒数，以拿到数据的时刻为起点每秒加（倒计时则减）；
 * 比赛时钟（秒数 / 阶段 / 是否在走）变化时重新开始。返回 mm:ss，没有秒数时为空。
 * 体育列表、注单里的滚球信息共用
 */
export function useMatchClock({ second, pe, running, countDown }: { second?: number; pe?: number; running: boolean; countDown: boolean }) {
  const [tick, setTick] = useState({ key: "", elapsed: 0 });
  const key = `${second}-${pe}-${running}`;
  const elapsed = tick.key === key ? tick.elapsed : 0;

  useEffect(() => {
    if (!running) return;
    return onEverySecond(() => setTick((t) => (t.key === key ? { key, elapsed: t.elapsed + 1 } : { key, elapsed: 1 })));
  }, [running, key]);

  if (second == null || Number.isNaN(second)) return "";
  const total = countDown ? Math.max(0, second - elapsed) : second + elapsed;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/**
 * 比赛计时，对应 h5 hooks/useMatchTimer：
 * 进行中的比赛按接口给的秒数每秒走表（篮球、冰球等倒计时），未开赛显示开赛时间。
 */
export function useMatchTimer(item: MatchItem) {
  const periods = useSports((s) => s.language?.matchPeriod);
  const hydrated = useHydrated();
  const { play } = showByMatchStatus(item.ms);
  const mc = item.mc;
  const matchTime = useMatchClock({ second: mc?.s, pe: mc?.pe, running: !!(play && mc?.s && mc?.r), countDown: COUNTDOWN_SIDS.includes(item.sid) });

  if (!play) return { matchPeriod: "", matchTime: hydrated ? formatBeginTime(item.bt) : "" };
  return { matchPeriod: (mc?.pe != null && periods?.[mc.pe]) || "", matchTime };
}
