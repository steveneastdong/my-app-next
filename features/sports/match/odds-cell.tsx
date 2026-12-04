"use client";

import { useEffect, useState, type MouseEvent } from "react";
import downIcon from "@/assets/h5/sports/img/SportsList/down.png";
import lockIcon from "@/assets/h5/sports/img/SportsList/od-lock.png";
import upIcon from "@/assets/h5/sports/img/SportsList/up.png";
import { useAddBet, useIsSelected } from "@/features/betting/add-bet";
import { useMatchTimer } from "./match-timer";
import type { Market, MarketGroup, MatchItem, MatchOption } from "@/lib/sports/types";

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

/** 一个可投注的赔率选项 */
export type OddsTarget = {
  match: MatchItem;
  group: MarketGroup;
  market: Market;
  op: MatchOption;
  /** 加入投注单时记录的玩法分类 */
  type: number;
};

/**
 * 赔率格子的行为（列表和热门赛事共用，外观各自写）：是否已在投注单里、赔率涨跌，
 * 以及点击加入投注单的处理函数
 */
export function useOddsButton({ match, group, market, op, type }: OddsTarget) {
  const addBet = useAddBet();
  const selected = useIsSelected(match.id, market.id, op.ty);
  const trend = useOddsTrend(op.od);
  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addBet({ match, mg: group, mk: market, op, type });
  };
  return { selected, trend, onClick };
}

/** 赔率数字（锁盘时显示锁）+ 涨跌箭头 */
export function OddsValue({ op, trend, lockClass, arrowClass }: { op: MatchOption; trend: number; lockClass: string; arrowClass: string }) {
  return (
    <>
      {op.od === -999 ? <img className={lockClass} src={lockIcon.src} alt="" /> : op.bod?.toFixed(2)}
      {trend !== 0 && <img className={arrowClass} src={(trend > 0 ? upIcon : downIcon).src} alt="" />}
    </>
  );
}

/** 锁盘图标 */
export const lockSrc = lockIcon.src;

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
