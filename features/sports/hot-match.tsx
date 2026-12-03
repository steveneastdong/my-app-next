"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import starIcon from "@/assets/h5/hotMatch/star.png";
import starNoSubscribeIcon from "@/assets/h5/hotMatch/starNoSubscribe.png";
import vsImg from "@/assets/h5/hotMatch/vs.png";
import downIcon from "@/assets/h5/sports/img/SportsList/down.png";
import lockIcon from "@/assets/h5/sports/img/SportsList/od-lock.png";
import rightPolygon from "@/assets/h5/sports/img/SportsList/rightPolygon.png";
import upIcon from "@/assets/h5/sports/img/SportsList/up.png";
import { matchType, useAddBet, useIsSelected } from "@/features/betting/add-bet";
import { useSession } from "@/lib/h5/session";
import { getConfigHotMatchList } from "./api";
import { COMPANY_LOGO, HOT_MTY_HANDICAP, hotSportOptions, sportImg } from "./constants";
import { useMatchTimer, useToggleSubscribe } from "./hooks";
import { usePolling } from "./polling";
import { useSports } from "./store";
import type { Market, MarketGroup, MatchItem, MatchOption } from "./types";
import styles from "./hot-match.module.scss";

const handicapGroup = (item: MatchItem) => {
  const options = hotSportOptions(item.sid, item.mc?.pe);
  return item.mg.find((g) => options.includes(g.pe) && HOT_MTY_HANDICAP.includes(g.mty));
};

function MatchTimer({ item }: { item: MatchItem }) {
  const { matchPeriod, matchTime } = useMatchTimer(item);
  return (
    <div className={styles.leagueTime}>
      {matchPeriod && <div>{matchPeriod}</div>}
      {matchTime && <div className={`${styles.leagueTimeRight} ${matchTime.length > 5 ? styles.leagueTimeRightLong : ""}`}>{matchTime}</div>}
    </div>
  );
}

/** 一个赔率格子，已加入投注单的高亮；分组按比赛状态判断（滚球 / 今日 / 早盘），与 h5 HotMatch 一致 */
function OddsCell({ item, group, market, op, compare }: { item: MatchItem; group: MarketGroup; market: Market; op: MatchOption; compare: number }) {
  const addBet = useAddBet();
  const selected = useIsSelected(item.id, market.id, op.ty);
  return (
    <div
      className={`${styles.teamOddsItem} ${selected ? styles.isSelected : ""}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addBet({ match: item, mg: group, mk: market, op, type: matchType(item) });
      }}
    >
      <span className={styles.oddsName}>{op.nm}</span>
      <span className={styles.oddsNumber}>
        {op.od === -999 ? <img className={styles.lockStatus} src={lockIcon.src} alt="" /> : op.bod?.toFixed(2)}
        {compare !== 0 && <img className={styles["change-arrow"]} src={(compare > 0 ? upIcon : downIcon).src} alt="" />}
      </span>
    </div>
  );
}

function Odds({ item, group, prev }: { item: MatchItem; group: MarketGroup | undefined; prev: MarketGroup | undefined }) {
  const market = group?.mks[0];
  const lock = (key: number) => (
    <div className={styles.teamOddsItem} key={key}>
      <img className={styles.lockStatus} src={lockIcon.src} alt="" />
    </div>
  );

  return (
    <div className={styles.oddsItemContanier}>
      <div className={styles.oddsItemTitle}>{group?.nm || "Cược Chấp"}</div>
      <div className={styles.oddsBox}>
        {group && market
          ? market.op.map((op, index) => {
              if (market.ss != 1) return lock(index);
              const prevOd = prev?.mks[0]?.op[index]?.od;
              const compare = op.od && prevOd ? Math.sign(op.od - prevOd) : 0;
              return <OddsCell key={index} item={item} group={group} market={market} op={op} compare={compare} />;
            })
          : [lock(0), lock(1)]}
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
  // 上一次的让球盘，用来显示赔率涨跌箭头
  const [prevGroups, setPrevGroups] = useState<Map<number, MarketGroup | undefined>>(new Map());
  const dataRef = useRef(data);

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
    setPrevGroups(new Map(dataRef.current.map((el) => [el.id, handicapGroup(el)])));
    dataRef.current = res.data ?? [];
    setData(dataRef.current);
    return true;
  }, [userName]);
  const runNow = usePolling(load, 5000, { enabled: inView });

  // 服务端给的是未登录视角（没有关注状态），已登录或没取到时立即刷新
  useEffect(() => {
    if (isLogin || !initial) void runNow();
  }, [isLogin, userName, initial, runNow]);

  useEffect(() => {
    if (!refetchSeq) return;
    const t = setTimeout(() => void runNow(), 300);
    return () => clearTimeout(t);
  }, [refetchSeq, runNow]);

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
              <img className={styles.leagueCollectImg} src={(item.subscribe ? starIcon : starNoSubscribeIcon).src} alt="" onClick={(e) => toggleSubscribe(e, item, 10)} />
              <div className={styles.marketsNum}>{item.tms || 0}</div>
              <img className={styles.playTotal} src={rightPolygon.src} alt="" />
            </div>
          </div>
          <MatchTimer item={item} />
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
          <Odds item={item} group={handicapGroup(item)} prev={prevGroups.get(item.id)} />
        </div>
      ))}
    </div>
  );
}
