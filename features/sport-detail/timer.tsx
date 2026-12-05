"use client";

import { useEffect, useState } from "react";
import { formatClock } from "./core/constants";
import type { MatchClock } from "./core/types";
import styles from "./detail.module.scss";

/**
 * 比赛时钟（m:ss），对应 h5 SportDetail/components/Timer：
 * 时钟在走时每秒加一；接口给的秒数和本地相差超过 2 秒才校正，避免每次刷新都跳一下
 */
export function MatchClockTimer({ mc }: { mc?: MatchClock }) {
  const [value, setValue] = useState<number | undefined>(mc?.s);
  const [synced, setSynced] = useState(mc?.s);

  if (mc?.s !== synced) {
    setSynced(mc?.s);
    if (mc?.s != null && (value === undefined || Math.abs(value - mc.s) > 2)) setValue(mc.s);
  }

  const running = !!mc?.r;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setValue((v) => (typeof v === "number" ? v + 1 : v)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  return <>{value !== undefined && formatClock(value)}</>;
}

/** 加载中的转圈，外观同 h5 用的 antd-mobile SpinLoading */
export function Spinner() {
  return (
    <svg className={styles.spinner} viewBox="0 0 32 32" aria-label="loading">
      <circle cx="16" cy="16" r="12" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="56 20" />
    </svg>
  );
}
