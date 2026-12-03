"use client";

import { useMemo, useRef, type ReactNode } from "react";
import animationIcon from "@/assets/h5/sports/img/SportsList/animation.png";
import animationGreyIcon from "@/assets/h5/sports/img/SportsList/animation-grey.png";
import cornerKickIcon from "@/assets/h5/sports/img/SportsList/cornerKick.png";
import downIcon from "@/assets/h5/sports/img/SportsList/down.png";
import halfScoreIcon from "@/assets/h5/sports/img/SportsList/halfScore.png";
import liveIcon from "@/assets/h5/sports/img/SportsList/live-video.png";
import liveGreyIcon from "@/assets/h5/sports/img/SportsList/live-video-grey.png";
import neutralIcon from "@/assets/h5/sports/img/SportsList/neutral.png";
import lockIcon from "@/assets/h5/sports/img/SportsList/od-lock.png";
import rightPolygon from "@/assets/h5/sports/img/SportsList/rightPolygon.png";
import singleTriangle from "@/assets/h5/sports/img/SportsList/singleTriangle.png";
import starIcon from "@/assets/h5/sports/img/SportsList/star.png";
import starNoSubscribeIcon from "@/assets/h5/sports/img/SportsList/starNoSubscribe.png";
import upIcon from "@/assets/h5/sports/img/SportsList/up.png";
import { useAddBet, useIsSelected } from "@/features/betting/add-bet";
import {
  COMPANY_LOGO,
  CRICKET_FORMAT,
  FIRST_PLAY_TEAM_SID,
  FORMAT_NAME,
  MTY_1X2,
  MTY_CORNER,
  MTY_HANDICAP,
  MTY_TOTAL,
  PLATE_SCORE_SID,
  ROUND_SCORE_SID,
  showByMatchStatus,
  SPECIAL_SCORE_SID,
  SPORT_PERIOD,
  sportOptions,
  THREE_COL,
  TITLE_FIRST,
  TITLE_SECOND,
} from "./constants";
import { useMatchTimer, useToggleSubscribe } from "./hooks";
import { useSports } from "./store";
import type { Market, MarketGroup, MatchItem } from "./types";
import { getCurrentSc, getMks } from "./utils";

/** 联赛名条 + 展开收起箭头，对应 h5 Lists/ItemHeader */
export function ItemHeader({ item, expanded }: { item: MatchItem; expanded: boolean }) {
  return (
    <div className="item-header-match-container">
      <div className="league-name">
        <div className="league-name-box">
          <img src={item.lg.lurl} alt="" />
          <p>{item.lg.na}</p>
        </div>
        <div className="control-area">
          <img className={`switch-img ${expanded ? "pickUp" : "expanded"}`} src={singleTriangle.src} alt="" />
        </div>
      </div>
    </div>
  );
}

/** 比赛阶段 + 计时 / 开赛时间 */
export function MatchTimer({ item }: { item: MatchItem }) {
  const { matchPeriod, matchTime } = useMatchTimer(item);
  return (
    <div className="league-time">
      {matchPeriod && <div>{matchPeriod}</div>}
      {matchTime && <div className={`league-time-right${matchTime.length > 5 ? " league-time-right-long" : ""}`}>{matchTime}</div>}
    </div>
  );
}

/**
 * 横向滑动的赔率区。h5 用 Swiper（滚动条模块）；列表不做虚拟滚动后每张卡片一个 Swiper 实例太重，
 * 这里改为原生横向滚动 + 吸附，沿用 Swiper 的类名和样式，外观一致。
 */
function OddsSlider({ slides, perView }: { slides: ReactNode[]; perView: number }) {
  const dragRef = useRef<HTMLDivElement>(null);
  const ratio = perView / slides.length;
  const locked = ratio >= 1;

  return (
    <div className="swiper mySwiper swiper-horizontal">
      <div
        className="swiper-wrapper odds-slider-wrapper"
        onScroll={(e) => {
          const el = e.currentTarget;
          const progress = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth);
          if (dragRef.current) dragRef.current.style.transform = `translateX(${progress * (1 / ratio - 1) * 100}%)`;
        }}
      >
        {slides.map((slide, i) => (
          <div key={i} className="swiper-slide" style={{ width: `${100 / perView}%` }}>
            {slide}
          </div>
        ))}
      </div>
      {!locked && (
        <div className="swiper-scrollbar swiper-scrollbar-horizontal">
          <div className="swiper-scrollbar-drag" ref={dragRef} style={{ width: `${ratio * 100}%` }} />
        </div>
      )}
    </div>
  );
}

type OddsColumn = Omit<MarketGroup, "mty" | "pe"> & { mty?: number; pe?: number; nm: string; mks: Market[] };

/** 按 id 索引上一次的列表；同一个数组只建一次索引 */
const prevIndexCache = new WeakMap<MatchItem[], Map<number, MatchItem>>();
function prevIndex(list: MatchItem[]) {
  let index = prevIndexCache.get(list);
  if (!index) {
    index = new Map(list.map((el) => [el.id, el]));
    prevIndexCache.set(list, index);
  }
  return index;
}

/** 一个赔率格子，已加入投注单的高亮 */
function OddsCell({ matchId, marketId, ty, onClick, children }: { matchId: number; marketId?: number; ty?: number; onClick: () => void; children: ReactNode }) {
  const selected = useIsSelected(matchId, marketId, ty);
  return (
    <div
      className={`card-item odds${selected ? " isSelected" : ""}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </div>
  );
}

/** 一列玩法（标题 + 两到三个赔率），对应 h5 RenderOp */
function RenderOp({ item, group }: { item: MatchItem; group: OddsColumn }) {
  const { mty, nm, mks } = group;
  // 只订阅这场比赛这一列的上一次赔率（拼成字符串），别的比赛刷新时这里不会跟着重新渲染
  const prevOdsKey = useSports((s) => {
    if (mty == null) return "";
    const found = prevIndex(s.prevLists).get(item.id);
    return found ? getMks(found.mg, mty).op.map((op) => op?.od ?? "").join(",") : "";
  });
  const prevOds = useMemo(() => (prevOdsKey ? prevOdsKey.split(",").map(Number) : null), [prevOdsKey]);
  const addBet = useAddBet();
  const type = useSports((s) => s.query.type);

  const market = mks[0];
  return (
    <div className="item-content-right-item">
      <div className="top-title">{nm}</div>
      <div className={`card-item-list${market?.op.length === 3 ? " card-item-list-three" : ""}`}>
        {market?.op.map((op, idx) => {
          const prevOd = prevOds?.[idx];
          const compare = op?.od && prevOd ? Math.sign(op.od - prevOd) : 0;
          return (
            <OddsCell
              key={idx}
              matchId={item.id}
              marketId={market.id}
              ty={op?.ty}
              onClick={() => {
                if (market.ss == 1) addBet({ match: item, mg: group, mk: market, op, type });
              }}
            >
              {market.ss == 1 ? (
                <div className="odds-item-content">
                  <span className="odds-title">{op.nm}</span>
                  <span className={`odds-number${compare > 0 ? " odds-number-up" : compare < 0 ? " odds-number-down" : ""}`}>
                    {op.od === -999 ? <img className="lock-status" src={lockIcon.src} alt="" /> : op.bod?.toFixed(2)}
                    {compare !== 0 && <img className="change-arrow" src={(compare > 0 ? upIcon : downIcon).src} alt="" />}
                  </span>
                </div>
              ) : (
                <img className="lock-status" src={lockIcon.src} alt="" />
              )}
            </OddsCell>
          );
        })}
      </div>
    </div>
  );
}

const EMPTY_MKS: Market[] = [{ ss: 0, op: [{}, {}] }];

/** 赔率区：让球 / 大小（足球、篮球再加独赢，足球再加角球），对应 h5 RenderOpWrap */
function RenderOpWrap({ item }: { item: MatchItem }) {
  const columns = useMemo(() => {
    const options = sportOptions(item.sid, item.mc?.pe);
    const find = (mtys: number[]) => item.mg.find((g) => options.includes(g.pe) && mtys.includes(g.mty));
    const col = (g: MarketGroup | undefined, nm: string): OddsColumn => ({ ...g, nm, mks: g && g.mks.length > 0 ? g.mks : EMPTY_MKS });

    const list: OddsColumn[] = [col(find(MTY_HANDICAP), TITLE_FIRST[item.sid] || "Cược chấp")];
    if (item.sid !== 92) list.push(col(find(MTY_TOTAL), TITLE_SECOND[item.sid] || "Tài Xỉu"));
    if (THREE_COL.includes(item.sid)) {
      list.push(col(find(MTY_1X2), "1x2"));
      if (item.sid === 1) list.push(col(find(MTY_CORNER), "Phạt góc"));
    }
    return list;
  }, [item]);

  // 四列时每屏两列共两屏，否则每屏两列
  const slides =
    columns.length === 4
      ? [columns.slice(0, 2), columns.slice(2, 4)].map((pair, i) => (
          <>
            {pair.map((g, j) => (
              <RenderOp key={`${g.mty}-${g.pe}-${i}-${j}`} item={item} group={g} />
            ))}
          </>
        ))
      : columns.map((g, i) => <RenderOp key={`${g.mty}-${g.pe}-${i}`} item={item} group={g} />);

  return (
    <div className="item-content-right-item-odds">
      <OddsSlider slides={slides} perView={columns.length === 4 ? 1 : 2} />
    </div>
  );
}

const ScoreItem = ({ icon, className, score }: { icon: string; className: string; score: [number, number] }) => (
  <div className="bottom-control-item-wrap">
    <div className="bottom-control-item">
      <img className={`bottom-control-img ${className}`} src={icon} alt="" />
      <span className="control-score">
        {score[0]}-{score[1]}
      </span>
    </div>
  </div>
);

/** 全场盘分 / 局分 / 赛制，对应 h5 BottomArea 的 RenderSetScore */
function SetScore({ item }: { item: MatchItem }) {
  if (item.sid === 14) {
    return (
      <div>
        <div className="bottom-control-item-wrap">
          <div className="bottom-control-item">
            <span className="cell-bold">{item.fmt != null ? CRICKET_FORMAT[item.fmt] : undefined}</span>
          </div>
        </div>
      </div>
    );
  }
  const setScore = PLATE_SCORE_SID.includes(item.sid)
    ? getCurrentSc(item.nsg, `${item.sid}001`, 5556)
    : ROUND_SCORE_SID.includes(item.sid)
      ? getCurrentSc(item.nsg, `${item.sid}001`, 5559)
      : null;
  const petName = item.formatId != null ? FORMAT_NAME[item.sid]?.[String(item.formatId)] : undefined;
  if (!setScore && !petName) return null;

  return (
    <div>
      <div className="bottom-control-item-wrap">
        <div className="bottom-control-item">
          {petName && <span className="cell-bold">{petName}</span>}
          {setScore && (
            <>
              <img className="bottom-control-img half-score" src={halfScoreIcon.src} alt="" />
              <span className="control-score cell-bold cell-bold-weight">
                {setScore[0]}-{setScore[1]}
              </span>
              <span className="separation-line cell-bold">|</span>
              <span className="cell-bold">({setScore[0] + setScore[1]})</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** 卡片底部：动画、中立场、半场比分、角球、每节比分、盘分，对应 h5 BottomArea */
function BottomArea({ item, sportId }: { item: MatchItem; sportId: number | null }) {
  const hasAnimation = !!item.as?.length;
  const isNeutral = item.ne === 1;
  const halfScore = getCurrentSc(item.nsg, sportId === 3 ? 3003 : sportId === 6 ? 6003 : 1002, 5);
  const cornerKickScore = getCurrentSc(item.nsg, 1000, 6);
  const hasLeftLine = hasAnimation || isNeutral || !!halfScore || !!cornerKickScore;
  const periodScores = sportId != null && SPORT_PERIOD[sportId] ? SPORT_PERIOD[sportId].map((pe) => getCurrentSc(item.nsg, pe)).filter((s) => !!s) : [];

  return (
    <div className="bottom-control">
      <div className="bottom-control-left">
        {hasAnimation && (
          <div className="bottom-control-item-wrap">
            <img className="bottom-control-img animation" src={(showByMatchStatus(item.ms).play ? animationIcon : animationGreyIcon).src} alt="" />
          </div>
        )}
        {isNeutral && (
          <div className="bottom-control-item-wrap">
            <img className="bottom-control-img neutral" src={neutralIcon.src} alt="" />
          </div>
        )}
        {halfScore && <ScoreItem icon={halfScoreIcon.src} className="half-score" score={halfScore} />}
        {cornerKickScore && <ScoreItem icon={cornerKickIcon.src} className="corner-kick" score={cornerKickScore} />}
        {periodScores.length > 0 && (
          <div className="bottom-control-item-wrap">
            <div className={hasLeftLine ? "period-score period-score-leftLine" : "period-score"}>
              {periodScores.map((s, i) => (
                <span key={i}>
                  {s![0]}-{s![1]}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="bottom-control-right">
        <SetScore item={item} />
      </div>
    </div>
  );
}

/** 一场赛事的卡片内容，对应 h5 Lists/ItemContent */
export function ItemContent({ item, onDetail }: { item: MatchItem; onDetail: () => void }) {
  const type = useSports((s) => s.query.type);
  const sportId = useSports((s) => s.query.sportId);
  const toggleSubscribe = useToggleSubscribe();
  const elementShow = showByMatchStatus(item.matchStatus);

  const yellow = getCurrentSc(item.nsg, 1000, 7);
  const red = getCurrentSc(item.nsg, 1000, 8);
  // 实时比分：网球等取最后一个时段的局分，板球取 19 类比分，其余取 5 类比分
  const score = SPECIAL_SCORE_SID.includes(item.sid)
    ? item.nsg?.length
      ? item.nsg[item.nsg.length - 1]?.sc
      : null
    : item.sid === 14
      ? getCurrentSc(item.nsg, `${sportId}001`, 19)
      : getCurrentSc(item.nsg, `${sportId ?? 1}001`, 5);
  const hasVideo = !!item.vs?.have;

  const team = (i: 0 | 1) => (
    <div className="league-team">
      <img className="team-img" src={item.ts[i]?.lurl || COMPANY_LOGO} alt="" />
      <span className="team-na">{item.ts[i]?.na}</span>
      {!!red?.[i] && <span className="get-card red">{red[i]}</span>}
      {!!yellow?.[i] && <span className="get-card yellow">{yellow[i]}</span>}
    </div>
  );

  const firstPlay = (i: 1 | 2) => FIRST_PLAY_TEAM_SID.includes(item.sid) && item.ssi === i && <span className="first-play-team" />;

  return (
    <div className="item-content-detail">
      <div className="item-content-title">
        <div className="league-collect">
          <img className="league-collect-img" src={(item.subscribe ? starIcon : starNoSubscribeIcon).src} alt="" onClick={(e) => toggleSubscribe(e, item, type)} />
          <MatchTimer item={item} />
          {hasVideo && <img className="league-img" src={(type === 1 || elementShow.play ? liveIcon : liveGreyIcon).src} alt="" />}
        </div>
      </div>

      <div className="item-content-wrap">
        <div className="item-content-left">
          <div className="league-match">
            {team(0)}
            {team(1)}
          </div>
        </div>
        <div className="item-content-right">
          <div className="item-content-right-item-first" onClick={onDetail}>
            <div className="play-total-container top-title">
              <span>{item.tms}</span>
              <img className="play-total" src={rightPolygon.src} alt="" />
            </div>
            <div className="card-item-list">
              <div className="card-item">
                <span className="team-score">{score ? score[0] : 0}</span>
                {firstPlay(1)}
              </div>
              <div className="card-item">
                <span className="team-score">{score ? score[1] : 0}</span>
                {firstPlay(2)}
              </div>
            </div>
          </div>
          <div className="render-op-wrap">
            <RenderOpWrap item={item} />
          </div>
        </div>
      </div>

      <BottomArea item={item} sportId={sportId} />
    </div>
  );
}
