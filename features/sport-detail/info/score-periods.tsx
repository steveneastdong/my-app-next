"use client";

import { useMemo } from "react";
import { NO_TOTAL_SPORTS, SCORE_PERIODS, ScoreType } from "../core/constants";
import { useDetail } from "../core/context";
import styles from "./match-info.module.scss";

/** 篮球每节、网球每盘等的比分，以及合计 */
export function ScorePeriods() {
  const { data } = useDetail();
  const sid = data.lg.sid;

  const arr = useMemo(() => {
    if (sid == null || !SCORE_PERIODS[sid]) return [];
    return SCORE_PERIODS[sid]
      .map(
        (pe) =>
          (data.nsg ?? []).find(
            (el) => (el.tyg === ScoreType.SetScore || el.tyg === ScoreType.GameScore || el.tyg === ScoreType.Score) && el.pe === pe,
          )?.sc,
      )
      .filter((s): s is [number, number] => Array.isArray(s));
  }, [data.nsg, sid]);

  if (!arr.length) return null;
  const showTotal = sid == null || !NO_TOTAL_SPORTS.includes(sid);
  const total = arr.reduce((acc, x) => [acc[0] + x[0], acc[1] + x[1]], [0, 0]);

  return (
    <div className={styles.scorePeriods}>
      <div className={styles.sets}>
        {arr.map((el, i) => (
          <span key={i}>{el.join("-")}</span>
        ))}
      </div>
      {showTotal && (
        <div className={styles.sum}>
          <strong>Tổng</strong>
          <strong>
            {total[0]}-{total[1]}
          </strong>
          <span className={styles.total}>({total[0] + total[1]})</span>
        </div>
      )}
    </div>
  );
}
