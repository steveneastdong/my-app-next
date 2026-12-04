"use client";

import defaultSport from "@/assets/h5/common/img/defaultSport.png";
import { useHydrated } from "@/lib/h5/hooks";
import { COUNTDOWN_SIDS, showByMatchStatus, sportImg } from "@/features/sports/core/constants";
import { formatBeginTime } from "@/features/sports/core/utils";
import { useMatchClock } from "@/features/sports/match/match-timer";
import { useMatchPeriodNames, usePeriodName } from "../core/language";
import type { OrderInfo } from "../core/types";
import { formatDate, MARKET_TYPE, matchTitle, PLATE } from "../core/utils";
import styles from "./order-info.module.scss";

/** 滚球注单的比赛阶段 + 走表时间，对应 h5 InfoItem 里的 RollingInfo（useMatchTimer） */
function RollingInfo({ item }: { item: OrderInfo }) {
  const periods = useMatchPeriodNames();
  const hydrated = useHydrated();
  const { play } = showByMatchStatus(item.matchStatus);
  const mc = item.mc;
  const time = useMatchClock({ second: mc?.s, pe: mc?.pe, running: !!(play && mc?.s && mc?.r), countDown: COUNTDOWN_SIDS.includes(item.sportId) });

  if (!play) return <span>{hydrated ? formatBeginTime(item.matchTime) : ""}</span>;
  return (
    <>
      <span>{(mc?.pe != null && periods?.[mc.pe]) || ""}</span>
      <span>{time}</span>
    </>
  );
}

/** 玩法行：分组 - 玩法 时段 (下注比分) (盘口类型) */
function MarketLine({ item, parlay }: { item: OrderInfo; parlay?: boolean }) {
  const periodName = usePeriodName()(item.matchPeriod);
  const showPeriod = !!periodName && !item.marketName.endsWith(periodName) && (!parlay || !!item.matchPeriod);
  return (
    <div className={styles.subTitle}>
      <span className={styles.item} style={parlay ? { marginRight: 0 } : undefined}>
        {parlay ? (
          <span>
            {MARKET_TYPE[item.market]} - {item.marketName}
          </span>
        ) : (
          <>
            {!!item.market && <span>{MARKET_TYPE[item.market]} - </span>}
            <span>{item.marketName}</span>
          </>
        )}
        {showPeriod && <span>{periodName}</span>}
        {!!item.betScore && <span>({item.betScore})</span>}({PLATE[item.oddsType]})
      </span>
    </div>
  );
}

function Rest({ item }: { item: OrderInfo }) {
  const hydrated = useHydrated();
  return (
    <>
      {item.market === 1 && (
        <div className={styles.subTitle}>
          <span className={styles.item}>
            <span>{item.betScore}</span>
            {!!item.mc && <RollingInfo item={item} />}
          </span>
        </div>
      )}
      <div className={styles.subTitle}>
        <span className={styles.item}>{item.tournamentName}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>Thời gian thi đấu: {hydrated ? formatDate(item.matchTime) : ""}</span>
      </div>
    </>
  );
}

/** 单关注单的投注项，对应 h5 unSettle/singlePanel/infoItem */
export function InfoItem({ item }: { item: OrderInfo }) {
  return (
    <li className={styles.content}>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <MarketLine item={item} />
      <Rest item={item} />
    </li>
  );
}

/** 串关注单里的一场，对应 h5 unSettle/collusionPanel/teamInfoItem */
export function TeamInfoItem({ item }: { item: OrderInfo }) {
  return (
    <li className={`${styles.content} ${styles.infoContent}`}>
      <span className={styles.mainTitle} style={{ alignItems: item.matchName.length < 41 ? "center" : undefined }}>
        <img className={styles.icon} src={sportImg(item.sportId) ?? defaultSport.src} alt="" />
        <p>{matchTitle(item.matchName)}</p>
      </span>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <MarketLine item={item} parlay />
      <Rest item={item} />
    </li>
  );
}
