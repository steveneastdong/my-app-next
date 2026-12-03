"use client";

import { useEffect, useState } from "react";
import downIcon from "@/assets/h5/sports/img/SportsList/down.png";
import lockIcon from "@/assets/h5/sports/img/SportsList/od-lock.png";
import upIcon from "@/assets/h5/sports/img/SportsList/up.png";
import { useAddBet, useIsSelected } from "@/features/betting/add-bet";
import { useMatchTimer } from "./hooks";
import type { Market, MarketGroup, MatchItem, MatchOption } from "./types";

/** 赔率涨跌箭头显示多久 */
const TREND_DURATION = 3000;

/**
 * 赔率涨跌：与上一次的赔率比较，变化后 3 秒内返回 1（涨）/ -1（跌），之后回到 0。
 * 每个格子自己记住上一次的值，列表和热门赛事共用
 */
export function useOddsTrend(od?: number) {
  const [state, setState] = useState({ od, trend: 0 });
  // 赔率变了：在渲染时直接更新（React 推荐的“随 props 调整 state”写法）
  if (od !== state.od) setState({ od, trend: od && state.od ? Math.sign(od - state.od) : 0 });

  useEffect(() => {
    if (!state.trend) return;
    const t = setTimeout(() => setState((s) => ({ ...s, trend: 0 })), TREND_DURATION);
    return () => clearTimeout(t);
  }, [state]);

  return state.trend;
}

/** 赔率格子用到的样式类名：列表用全局类名，热门赛事用 CSS Modules */
export type OddsClasses = {
  cell: string;
  selected: string;
  /** 名称和赔率外面再包一层（列表有，热门没有） */
  content?: string;
  name: string;
  number: string;
  up?: string;
  down?: string;
  lock: string;
  arrow: string;
};

/** 锁盘的格子 */
export function LockCell({ classes }: { classes: OddsClasses }) {
  return (
    <div className={classes.cell}>
      <img className={classes.lock} src={lockIcon.src} alt="" />
    </div>
  );
}

/** 一个可投注的赔率格子：点击加入投注单，已加入的高亮，赔率变化时显示涨跌箭头 */
export function OddsButton({
  match,
  group,
  market,
  op,
  type,
  classes,
}: {
  match: MatchItem;
  group: MarketGroup;
  market: Market;
  op: MatchOption;
  /** 加入投注单时记录的玩法分类 */
  type: number;
  classes: OddsClasses;
}) {
  const addBet = useAddBet();
  const selected = useIsSelected(match.id, market.id, op.ty);
  const trend = useOddsTrend(op.od);
  const trendClass = trend > 0 ? classes.up : trend < 0 ? classes.down : undefined;

  const body = (
    <>
      <span className={classes.name}>{op.nm}</span>
      <span className={[classes.number, trendClass].filter(Boolean).join(" ")}>
        {op.od === -999 ? <img className={classes.lock} src={lockIcon.src} alt="" /> : op.bod?.toFixed(2)}
        {trend !== 0 && <img className={classes.arrow} src={(trend > 0 ? upIcon : downIcon).src} alt="" />}
      </span>
    </>
  );

  return (
    <div
      className={selected ? `${classes.cell} ${classes.selected}` : classes.cell}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addBet({ match, mg: group, mk: market, op, type });
      }}
    >
      {classes.content ? <div className={classes.content}>{body}</div> : body}
    </div>
  );
}

/** 比赛阶段 + 计时 / 开赛时间（列表和热门赛事共用，样式类名由调用方给） */
export function MatchTimer({ item, classes }: { item: MatchItem; classes: { root: string; right: string; long: string } }) {
  const { matchPeriod, matchTime } = useMatchTimer(item);
  return (
    <div className={classes.root}>
      {matchPeriod && <div>{matchPeriod}</div>}
      {matchTime && <div className={matchTime.length > 5 ? `${classes.right} ${classes.long}` : classes.right}>{matchTime}</div>}
    </div>
  );
}
