"use client";

import { useEffect, useState } from "react";
import orderTipImg from "@/assets/h5/sports/img/order-item-tip.png";
import deleteTrashImg from "@/assets/h5/sports/img/SportsList/deleteTrash.png";
import { showByMatchStatus } from "@/domain/sports/constants";
import { getCurrentSc } from "@/domain/sports/utils";
import { NumKeyBoard } from "./num-keyboard";
import { ODDS_TYPE_NAME, secToTime, typeTitle, winAmount } from "@/domain/sports/odds";
import type { BetLanguage } from "@/domain/sports/bet-language";
import { useBetStore } from "@/domain/sports/bet-store";
import { OrderStatus, type BetItem } from "@/domain/sports/bet-types";

const pad = (n: number) => String(n).padStart(2, "0");

/** 开赛时间：有队伍的 DD-MM HH:mm，冠军盘 DD-MM-YYYY HH:mm（浏览器本地时区） */
function beginTime(ts: number, withYear: boolean) {
  const d = new Date(ts);
  const date = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}${withYear ? `-${d.getFullYear()}` : ""}`;
  return `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 每秒刷新一次的当前时间，用来走比赛时钟 */
function useNow(enabled: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [enabled]);
  return now;
}

/** 足球滚球的让球 / 大小玩法，显示下单时对应时段的比分（h5 realTimeScoreByMty） */
function scoreByMty(item: BetItem) {
  const { teamInfo: t } = item;
  if (item.type !== 1 || t.sid !== 1 || ![1000, 1007].includes(item.mty)) return null;
  const pe = t.mc?.pe;
  const periods = pe === 1002 ? [1001, 1002] : pe === 1004 ? [1001, 1003] : null;
  if (!periods || item.pe == null || !periods.includes(item.pe)) return null;
  return getCurrentSc(t.nsg, `${t.sid}001`, 5);
}

/**
 * 投注单里的一项，对应 h5 Betting/BetList/RenderMatchItem：
 * 选项、对阵、玩法、比分和比赛时钟、赔率、可赢金额、金额键盘，以及重复 / 不支持串关 / 已关闭 / 赔率变化的提示
 */
export function BetItemRow({ item, isSelectSeries, language }: { item: BetItem; isSelectSeries: boolean; language: BetLanguage | null }) {
  const orderStatus = useBetStore((s) => s.orderStatus);
  const deleteBetItem = useBetStore((s) => s.deleteBetItem);
  const amountValue = useBetStore((s) => s.betAmountValueList.find((el) => el.betKey === item.betKey)?.amountValue ?? "0");
  const isHasRepeat = useBetStore((s) => isSelectSeries && s.betList.filter((el) => el.matchId === item.matchId).length > 1);
  const prevBod = useBetStore((s) => s.prevRealTimeList.find((el) => el.betKey === item.betKey)?.bod);
  const isOdChange = prevBod !== undefined && prevBod !== item.bod;

  const t = item.teamInfo;
  // h5 里 ms 为 0 时不显示比赛时钟
  const play = !!t.ms && showByMatchStatus(t.ms).play;
  const now = useNow(play && !!t.mc?.r && !!t.mc?.s);

  let countTime = "";
  if (play) {
    const periodName = (t.mc?.pe != null && language?.matchPeriod[t.mc.pe]) || "";
    let seconds = t.mc?.s;
    // 时钟在走时，从加入投注单那一刻的秒数往后推
    if (seconds && t.mc?.r && now !== null && item.addedAt) seconds += Math.max(0, Math.floor((now - item.addedAt) / 1000));
    countTime = seconds ? `${periodName} ${secToTime(seconds)}` : periodName;
  } else {
    countTime = `Thời gian thi đấu: ${beginTime(t.bt, t.ts.length === 0)}`;
  }

  const realTimeScore = getCurrentSc(t.nsg, `${t.sid}001`, 5);
  const mtyScore = scoreByMty(item);
  const periodName = item.pe != null ? language?.period[item.pe] : undefined;
  const canWin = amountValue ? winAmount(item.odt, amountValue, item.od).toFixed(2) : null;

  // 几种情况可能同时出现：文字按下面的优先级取一个，底色由样式里排在后面的类决定（与 h5 一致）
  const noParlay = isSelectSeries && item.au === 0;
  const isBetClosed = item.ss !== 1;
  const showTip = isHasRepeat || noParlay || isBetClosed || isOdChange;
  const tipText = isHasRepeat
    ? "Không thể chọn cùng một trận đấu"
    : isSelectSeries && item.au !== 1
      ? "Không hỗ trợ Cược Xiên"
      : isBetClosed
        ? "Kèo đặt cược đã đóng"
        : "Tỉ lệ cược thay đổi";
  const tipClass = [isHasRepeat && "isHasRepeat", isBetClosed && "isBetClosed", noParlay && "noParlay", isOdChange && "isOdChange"].filter(Boolean).join(" ");

  return (
    <div className="straight-bet-item-info match-odd-item">
      <div className="straight-bet-item-info-wrap">
        <div className="match-option-detail">
          <div className="match-option">
            <p className="match-option-name">{item.nm}</p>
            <p className="match-name">{t.ts.length > 0 ? `${t.ts[0]?.na} vs ${t.ts[1]?.na}` : t.nm}</p>
            <p className="match-line">
              {!!item.type && <span>{typeTitle(item.type)} - </span>}
              <span>{item.mgNm} </span>
              {item.type === 1 && periodName && !item.mgNm?.endsWith(periodName) && <span>{periodName} </span>}
              {mtyScore && (
                <span>
                  ({mtyScore[0]}-{mtyScore[1]})
                </span>
              )}
              <span>{isSelectSeries ? "(Kèo Châu Âu)" : `(${ODDS_TYPE_NAME[item.odt ?? 1] ?? ""})`}</span>
            </p>
            <p className="match-line">
              {realTimeScore && (
                <span style={{ marginRight: 3 }}>
                  {realTimeScore[0]}-{realTimeScore[1]}
                </span>
              )}
              {countTime && <span>{countTime}</span>}
            </p>
            <p className="match-league">{t.lg.na}</p>
          </div>

          <div className="match-tools">
            <div className="match-odd-box">
              <div className={`match-odd-wrap${isOdChange ? " match-odd-wrap-change" : ""}`}>
                <p className="match-odd">
                  <span className="match-odd-value">
                    <span className="text-odd-block">@</span>
                    <span className="text-odd-block">{isSelectSeries ? item.od : item.bod}</span>
                  </span>
                </p>
              </div>
              {orderStatus === OrderStatus.Initial && item.ss === 1 && !isSelectSeries && canWin && (
                <p className="match-profit">
                  <span>Có thể thắng:</span>
                  <span className="can-win-profit">{canWin}</span>
                </p>
              )}
            </div>
            {orderStatus === OrderStatus.Initial && (
              <img className="delete-btn" src={deleteTrashImg.src} alt="" onClick={() => deleteBetItem(item.betKey)} />
            )}
          </div>
        </div>

        {!isSelectSeries && orderStatus === OrderStatus.Initial && item.ss === 1 && <NumKeyBoard smin={item.smin} smax={item.smax} betKey={item.betKey} />}
      </div>

      {showTip && (
        <div className={`straight-bet-item-info-tip ${tipClass}`}>
          <img className="order-tip" src={orderTipImg.src} alt="" />
          <span>{tipText}</span>
        </div>
      )}
    </div>
  );
}
