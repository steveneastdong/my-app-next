"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import starIcon from "@/assets/h5/hotMatch/star.png";
import starNoSubscribeIcon from "@/assets/h5/hotMatch/starNoSubscribe.png";
import vsImg from "@/assets/h5/hotMatch/vs.png";
import rightPolygon from "@/assets/h5/sports/img/SportsList/rightPolygon.png";
import { matchType } from "@/domain/sports/add-bet";
import { useSession } from "@/lib/session";
import { getConfigHotMatchList } from "../core/api";
import { COMPANY_LOGO, PlayType, sportImg } from "@/domain/sports/constants";
import { HOT_MTY_HANDICAP, hotSportOptions } from "../core/constants";
import { useToggleSubscribe } from "../match/subscribe";
import { lockSrc, MatchTimer, OddsValue, useOddsButton, type OddsTarget } from "../match/odds-cell";
import { usePolling } from "@/lib/use-polling";
import { useSports } from "../core/store";
import type { MatchItem } from "@/domain/sports/types";
import styles from "./hot-match.module.scss";

const handicapGroup = (item: MatchItem) => {
  const options = hotSportOptions(item.sid, item.mc?.pe);
  return item.mg.find((g) => options.includes(g.pe) && HOT_MTY_HANDICAP.includes(g.mty));
};

const TIMER_CLASSES = { root: styles.leagueTime, right: styles.leagueTimeRight, long: styles.leagueTimeRightLong };

/** 热门赛事里可投注的赔率格子 */
function HotOddsCell(target: OddsTarget) {
  const { selected, trend, onClick } = useOddsButton(target);
  return (
    <div className={selected ? `${styles.teamOddsItem} ${styles.isSelected}` : styles.teamOddsItem} onClick={onClick}>
      <span className={styles.oddsName}>{target.op.nm}</span>
      <span className={styles.oddsNumber}>
        <OddsValue op={target.op} trend={trend} lockClass={styles.lockStatus} arrowClass={styles["change-arrow"]} />
      </span>
    </div>
  );
}

/** 热门赛事里锁盘的格子 */
function HotLockCell() {
  return (
    <div className={styles.teamOddsItem}>
      <img className={styles.lockStatus} src={lockSrc} alt="" />
    </div>
  );
}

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
              <HotOddsCell key={index} match={item} group={group} market={market} op={op} type={matchType(item)} />
            ) : (
              <HotLockCell key={index} />
            ),
          )
        ) : (
          <>
            <HotLockCell />
            <HotLockCell />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 一张热门赛事卡片。每 5 秒刷新都会拿到全新的数据对象，这里按序列化结果比较，
 * 数据没变的卡片跳过重新渲染（与赛事列表的行一致）
 */
const HotCard = memo(
  function HotCard({ item, type }: { item: MatchItem; sig: string; type: number }) {
    const router = useRouter();
    const toggleSubscribe = useToggleSubscribe();
    return (
      <div className={styles.matchItem} onClick={() => router.push(`/sport-detail/${item.id}?type=${type}&currentMenu=bet`)}>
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
    );
  },
  (a, b) => a.sig === b.sig && a.type === b.type,
);

/** 列表上方横向滚动的热门赛事卡片，对应 h5 SportsList/components/HotMatch */
export function HotMatch({ initial }: { initial: MatchItem[] | null }) {
  const { isLogin, userName } = useSession();
  const type = useSports((s) => s.query.type);
  const refetchSeq = useSports((s) => s.refetchSeq);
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

  const cards = useMemo(() => data.map((item) => ({ item, sig: JSON.stringify(item) })), [data]);

  if (!data.length) return null;

  return (
    <div className={styles.hotMatchWrap} ref={wrapRef}>
      {cards.map(({ item, sig }) => (
        <HotCard key={item.id} item={item} sig={sig} type={type} />
      ))}
    </div>
  );
}
