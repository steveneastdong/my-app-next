"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import starIcon from "@/assets/h5/hotMatch/star.png";
import starNoSubscribeIcon from "@/assets/h5/hotMatch/starNoSubscribe.png";
import vsImg from "@/assets/h5/hotMatch/vs.png";
import rightPolygon from "@/assets/h5/sports/img/SportsList/rightPolygon.png";
import { matchType } from "@/features/betting/add-bet";
import { useSession } from "@/lib/h5/session";
import { getConfigHotMatchList } from "./api";
import { COMPANY_LOGO, HOT_MTY_HANDICAP, hotSportOptions, PlayType, sportImg } from "./constants";
import { useToggleSubscribe } from "./hooks";
import { LockCell, MatchTimer, OddsButton, type OddsClasses } from "./odds-cell";
import { usePolling } from "./polling";
import { useSports } from "./store";
import type { MatchItem } from "./types";
import styles from "./hot-match.module.scss";

const handicapGroup = (item: MatchItem) => {
  const options = hotSportOptions(item.sid, item.mc?.pe);
  return item.mg.find((g) => options.includes(g.pe) && HOT_MTY_HANDICAP.includes(g.mty));
};

const TIMER_CLASSES = { root: styles.leagueTime, right: styles.leagueTimeRight, long: styles.leagueTimeRightLong };

const ODDS_CLASSES: OddsClasses = {
  cell: styles.teamOddsItem,
  selected: styles.isSelected,
  name: styles.oddsName,
  number: styles.oddsNumber,
  lock: styles.lockStatus,
  arrow: styles["change-arrow"],
};

/** 让球盘：可投注的显示赔率，否则显示锁；分组按比赛状态判断（滚球 / 今日 / 早盘），与 h5 HotMatch 一致 */
function Odds({ item }: { item: MatchItem }) {
  const group = handicapGroup(item);
  const market = group?.mks[0];
  return (
    <div className={styles.oddsItemContanier}>
      <div className={styles.oddsItemTitle}>{group?.nm || "Cược Chấp"}</div>
      <div className={styles.oddsBox}>
        {group && market ? (
          market.op.map((op, index) =>
            market.ss == 1 ? (
              <OddsButton key={index} match={item} group={group} market={market} op={op} type={matchType(item)} classes={ODDS_CLASSES} />
            ) : (
              <LockCell key={index} classes={ODDS_CLASSES} />
            ),
          )
        ) : (
          <>
            <LockCell classes={ODDS_CLASSES} />
            <LockCell classes={ODDS_CLASSES} />
          </>
        )}
      </div>
    </div>
  );
}

/** 列表上方横向滚动的热门赛事卡片，对应 h5 SportsList/components/HotMatch */
export function HotMatch({ initial }: { initial: MatchItem[] | null }) {
  const router = useRouter();
  const { isLogin, userName } = useSession();
  const type = useSports((s) => s.query.type);
  const refetchSeq = useSports((s) => s.refetchSeq);
  const toggleSubscribe = useToggleSubscribe();
  const [data, setData] = useState<MatchItem[]>(initial ?? []);

  // 卡片区滚出屏幕后暂停刷新，滚回来时（距上次超过 5 秒）立即补刷
  const [inView, setInView] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hasData = data.length > 0;
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => setInView(!!entries[0]?.isIntersecting));
    observer.observe(el);
    return () => {
      observer.disconnect();
      setInView(true);
    };
  }, [hasData]);

  const load = useCallback(async () => {
    const res = await getConfigHotMatchList(userName);
    if (res.code !== 0) return false;
    setData(res.data ?? []);
    return true;
  }, [userName]);
  const runNow = usePolling(load, 5000, { enabled: inView, refetchSignal: refetchSeq });

  // 服务端给的是未登录视角（没有关注状态），已登录或没取到时立即刷新
  useEffect(() => {
    if (isLogin || !initial) void runNow();
  }, [isLogin, userName, initial, runNow]);

  if (!data.length) return null;

  return (
    <div className={styles.hotMatchWrap} ref={wrapRef}>
      {data.map((item) => (
        <div key={item.id} className={styles.matchItem} onClick={() => router.push(`/sport-detail/${item.id}?type=${type}&currentMenu=bet`)}>
          <div className={styles.hotMatchHeader}>
            <div className={styles.league}>
              <img className={styles.sportImg} src={sportImg(item.sid)} alt="" />
              <span className={styles.leagueName}>{item.lg.na}</span>
            </div>
            <div className={styles.headerRight}>
              <img className={styles.leagueCollectImg} src={(item.subscribe ? starIcon : starNoSubscribeIcon).src} alt="" onClick={(e) => toggleSubscribe(e, item, PlayType.Hot)} />
              <div className={styles.marketsNum}>{item.tms || 0}</div>
              <img className={styles.playTotal} src={rightPolygon.src} alt="" />
            </div>
          </div>
          <MatchTimer item={item} classes={TIMER_CLASSES} />
          <div className={styles.teamBox}>
            <div className={styles.team}>
              <img className={styles.teamLogo} src={item.ts[0]?.lurl || COMPANY_LOGO} alt="" />
              <p className={styles.teamName}>{item.ts[0]?.na}</p>
            </div>
            <div className={styles.vsIcon}>
              <img className={styles.vsImg} src={vsImg.src} alt="vs" />
            </div>
            <div className={styles.team}>
              <img className={styles.teamLogo} src={item.ts[1]?.lurl || COMPANY_LOGO} alt="" />
              <p className={styles.teamName}>{item.ts[1]?.na}</p>
            </div>
          </div>
          <Odds item={item} />
        </div>
      ))}
    </div>
  );
}
