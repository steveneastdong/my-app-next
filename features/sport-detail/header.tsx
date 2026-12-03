"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import Marquee from "react-fast-marquee";
import backSvg from "@/assets/h5/common/svg/back.svg";
import scheduleSvg from "@/assets/h5/common/svg/schedule.svg";
import arrowDownSvg from "@/assets/h5/sports/svg/arrow-down.svg";
import iconCorner2Svg from "@/assets/h5/sports/svg/icon-corner-2.svg";
import iconHt2Svg from "@/assets/h5/sports/svg/icon-ht-2.svg";
import { getMatchList } from "@/features/sports/api";
import { COMPANY_LOGO, s3Url } from "@/features/sports/constants";
import { useHydrated } from "@/features/sports/hooks";
import type { MatchItem } from "@/features/sports/types";
import { formatBeginTime, formatDay } from "@/features/sports/utils";
import { getScores, MatchStatus, OUTRIGHT_MATCH, ScoreType } from "./constants";
import { useDetail } from "./context";
import { MatchClockTimer, Spinner } from "./timer";
import styles from "./styles/header.module.scss";
import siblingStyles from "./styles/siblings.module.scss";

const time = (ts: number) => formatBeginTime(ts).split(" ")[1];

/** 联赛名（跑马灯）+ 展开同联赛赛事的箭头 */
function League({ showSiblings }: { showSiblings: boolean }) {
  const { data } = useDetail();
  return (
    <div className={styles.league}>
      <div className={styles.logo}>
        <img src={data.lg.lurl} alt="" />
      </div>
      <div className={styles.name}>
        <Marquee>
          <span style={{ marginRight: "100px" }}>{data.nm}</span>
        </Marquee>
      </div>
      {data.ty !== OUTRIGHT_MATCH && (
        <div className={`${styles.arrow} ${showSiblings ? styles.arrowUp : ""}`}>
          <img src={arrowDownSvg.src} alt="" />
        </div>
      )}
    </div>
  );
}

/** 页面滚动后头部换成：主队 比分/时间 客队 */
function MatchBrief() {
  const { data, language } = useDetail();
  const hydrated = useHydrated();
  const isLive = data.ms === MatchStatus.Live;
  const isEnded = data.ms === MatchStatus.Ended;
  const score = data.nsg?.find((el) => el.tyg === ScoreType.Score)?.sc;

  const info =
    !isLive && !isEnded ? (
      <div className={styles.info}>
        <div>{hydrated ? formatDay(data.bt) : ""}</div>
        <div>{hydrated ? time(data.bt) : ""}</div>
      </div>
    ) : (
      <div className={styles.info}>
        <div>
          <span>{data.mc?.pe != null ? language?.matchPeriod[data.mc.pe] : ""}</span>
          {isLive && !!data.mc?.s && (
            <span className={styles.time}>
              <MatchClockTimer mc={data.mc} />
            </span>
          )}
        </div>
        <div>
          {score?.[0]} - {score?.[1]}
        </div>
      </div>
    );

  return (
    <div className={styles.match}>
      <div className={styles.home}>
        <img className={styles.logo} src={data.ts[0]?.lurl || COMPANY_LOGO} alt="" />
        <div className={styles.name}>{data.ts[0]?.na}</div>
      </div>
      {info}
      <div className={styles.away}>
        <img className={styles.logo} src={data.ts[1]?.lurl || COMPANY_LOGO} alt="" />
        <div className={styles.name}>{data.ts[1]?.na}</div>
      </div>
    </div>
  );
}

/** 同联赛的一场赛事 */
function SiblingItem({ item, onClose }: { item: MatchItem; onClose: () => void }) {
  const router = useRouter();
  const { type, language } = useDetail();
  const hydrated = useHydrated();
  const ts = item.ts ?? [];
  const isEarly = item.ms !== MatchStatus.Live && item.ms !== MatchStatus.Ended;

  const team = (i: 0 | 1, cls: string) => (
    <div className={cls}>
      <img className={siblingStyles.logo} src={ts[i]?.lurl || COMPANY_LOGO} alt="" />
      <div className={siblingStyles.name}>{ts[i]?.na}</div>
    </div>
  );

  let body;
  if (isEarly) {
    body = (
      <div className={siblingStyles.normal}>
        <div className={siblingStyles.date}>{hydrated ? formatDay(item.bt) : ""}</div>
        <div className={siblingStyles.status}>
          {team(0, siblingStyles.home)}
          <div className={siblingStyles.time}>{hydrated ? time(item.bt) : ""}</div>
          {team(1, siblingStyles.away)}
        </div>
      </div>
    );
  } else {
    const { showing, sub, corner, firstHalf } = getScores(item);
    body = (
      <div className={siblingStyles.live}>
        <div className={siblingStyles.period}>
          <span>{item.mc?.pe != null ? language?.matchPeriod[item.mc.pe] : ""}</span>
          {!!item.mc?.s && (
            <span className={siblingStyles.time}>
              <MatchClockTimer mc={item.mc} />
            </span>
          )}
        </div>
        <div className={siblingStyles.status}>
          {team(0, siblingStyles.home)}
          <div className={siblingStyles.score}>
            {showing[0]} - {showing[1]}
          </div>
          {team(1, siblingStyles.away)}
        </div>
        <div className={siblingStyles.extra}>
          {!!firstHalf && (
            <div className={siblingStyles.item}>
              <div className={siblingStyles.icon}>
                <img src={iconHt2Svg.src} alt="" />
              </div>
              <div className={siblingStyles.text}>
                {firstHalf[0]}-{firstHalf[1]}
              </div>
            </div>
          )}
          {!!corner && (
            <div className={siblingStyles.item}>
              <div className={siblingStyles.icon}>
                <img src={iconCorner2Svg.src} alt="" />
              </div>
              <div className={siblingStyles.text}>
                {corner[0] ?? 0}-{corner[1] ?? 0}
              </div>
            </div>
          )}
          {!!sub && (
            <div className={siblingStyles.item}>
              <div className={siblingStyles.text}>
                ({sub[0]}-{sub[1]})
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={siblingStyles.section}
      onClick={() => {
        onClose();
        router.push(`/sport-detail/${item.id}?type=${type}`);
      }}
    >
      <div className={siblingStyles.league}>
        <img src={item.lg.lurl || COMPANY_LOGO} alt="" />
        <div className={siblingStyles.text}>{item.lg.na}</div>
      </div>
      {body}
    </div>
  );
}

/** 同联赛的其他赛事，点头部联赛名展开，对应 h5 SportDetail/components/Siblings */
function Siblings({ onClose }: { onClose: () => void }) {
  const { data, type } = useDetail();
  const outerRef = useRef<HTMLDivElement>(null);
  const [list, setList] = useState<MatchItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMatchList({ leagueId: data.lg.id, type: type === 102 ? 8 : type, sportId: data.sid, orderBy: 0 })
      .then((res) => !cancelled && setList(res.data?.list ?? []))
      .catch(() => !cancelled && setList([]));
    return () => {
      cancelled = true;
    };
  }, [data.lg.id, data.sid, type]);

  // 弹层打开时锁住页面滚动
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const onOuterClick = (e: MouseEvent) => {
    if (e.target === outerRef.current) onClose();
  };

  let content;
  if (!list) {
    content = (
      <div className={siblingStyles.loading}>
        <Spinner />
      </div>
    );
  } else if (!list.length) {
    content = (
      <div className={siblingStyles.loading}>
        <div>Not Found</div>
      </div>
    );
  } else {
    content = (
      <div className={siblingStyles.list}>
        {list.map((el) => (
          <SiblingItem key={el.id} item={el} onClose={onClose} />
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={siblingStyles.mask} />
      <div className={siblingStyles.outer} ref={outerRef} onClick={onOuterClick}>
        <div className={siblingStyles.wrapper}>
          <div>{content}</div>
        </div>
      </div>
    </>
  );
}

/** 详情页顶部：返回、联赛名 / 滚动后显示比分、注单入口，对应 h5 SportDetail/components/Header */
export function DetailHeader() {
  const router = useRouter();
  const { data, type, showSiblings, setShowSiblings } = useDetail();
  const isOutright = data.ty === OUTRIGHT_MATCH;
  const [scrolledDiff, setScrolledDiff] = useState(-1);

  // 滚过比分区一半后，头部从联赛名切换成比分（节流 300ms，首次立即执行）
  useEffect(() => {
    if (isOutright) return;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      last = Date.now();
      const h = document.getElementById("J_matchInfo")?.offsetHeight || 0;
      setScrolledDiff(window.scrollY - h / 2);
    };
    const onScroll = () => {
      const wait = 300 - (Date.now() - last);
      clearTimeout(timer);
      if (wait <= 0) measure();
      else timer = setTimeout(measure, wait);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, [isOutright]);

  return (
    <>
      <div className={styles.header} style={{ backgroundImage: `url(${s3Url("/sports/img/SportDetail/bg.png")})` }}>
        <a className={styles.backwards} onClick={() => router.push(`/sports?type=${type}`)}>
          <img src={backSvg.src} alt="" />
        </a>
        <div className={styles.selector} onClick={() => !isOutright && setShowSiblings(true)}>
          {(scrolledDiff <= 0 || isOutright) && <League showSiblings={showSiblings} />}
          {scrolledDiff > 32 && !isOutright && <MatchBrief />}
        </div>
        <a className={styles.bets} onClick={() => router.push("/notes/sport")}>
          <img src={scheduleSvg.src} alt="" />
        </a>
      </div>
      {showSiblings && <Siblings onClose={() => setShowSiblings(false)} />}
    </>
  );
}
