"use client";

import iconCornerSvg from "@/assets/h5/sports/svg/icon-corner.svg";
import iconHtSvg from "@/assets/h5/sports/svg/icon-ht.svg";
import { useHydrated } from "@/lib/hooks";
import { formatBeginTime } from "@/domain/sports/utils";
import { getScores, MatchStatus } from "../core/constants";
import { useDetail } from "../core/context";
import { MatchClockTimer } from "../timer";
import styles from "./match-info.module.scss";

/** 两队中间：比赛阶段 + 时钟 + 比分（进行中 / 已结束），或开赛时间 + VS（未开赛） */
export function MatchStatusView() {
  const { data, language } = useDetail();
  const hydrated = useHydrated();
  const { showing, sub, corner, firstHalf } = getScores(data);
  const diff = (showing[0] ?? 0) - (showing[1] ?? 0);

  if (data.ms === MatchStatus.Live || data.ms === MatchStatus.Ended) {
    return (
      <div className={styles.status}>
        {data.ms === MatchStatus.Live && (
          <div className={styles.period}>
            <span>{data.mc?.pe != null ? language?.matchPeriod[data.mc.pe] : ""}</span>
            {!!data.mc?.s && (
              <span className={styles.time}>
                <MatchClockTimer mc={data.mc} />
              </span>
            )}
          </div>
        )}
        {data.ms === MatchStatus.Ended && (
          <div className={styles.period}>
            <span>{language?.matchStatus[data.ms]}</span>
          </div>
        )}

        <div className={styles.score}>
          <div className={`${styles.value} ${diff > 0 ? styles.winning : ""}`}>{showing[0]}</div>
          <div className={styles.divider} />
          <div className={`${styles.value} ${diff < 0 ? styles.winning : ""}`}>{showing[1]}</div>
        </div>

        <div className={styles.extra}>
          {!!firstHalf && (
            <div className={styles.item}>
              <div className={styles.icon}>
                <img src={iconHtSvg.src} alt="" />
              </div>
              <div className={styles.text}>
                {firstHalf[0]}-{firstHalf[1]}
              </div>
            </div>
          )}
          {!!corner && (
            <div className={styles.item}>
              <div className={styles.icon}>
                <img src={iconCornerSvg.src} alt="" />
              </div>
              <div className={styles.text}>
                {corner[0] ?? 0}-{corner[1] ?? 0}
              </div>
            </div>
          )}
          {!!sub && (
            <div className={styles.item}>
              <div className={styles.text}>
                {sub[0]}-{sub[1]}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const [date, time] = hydrated ? formatBeginTime(data.bt).split(" ") : ["", ""];
  return (
    <div className={`${styles.status} ${styles.statusPre}`}>
      <div className={styles.period}>
        <span>{language?.matchStatus[data.ms]}</span>
      </div>
      <div className={styles.startTime}>
        <div>{date}</div>
        <div>{time}</div>
      </div>
      <div className={styles.vs}>VS</div>
    </div>
  );
}
