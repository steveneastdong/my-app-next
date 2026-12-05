"use client";

import { useState } from "react";
import moreImg from "@/assets/h5/sports/notes/more.svg";
import tipsImg from "@/assets/h5/sports/notes/tips.png";
import { CenterAlert, CopyText } from "../shared/common";
import type { OrderInfo, OrderList } from "../core/types";
import {
  BET_STATUS_TXT,
  formatDate,
  formatFloat,
  HALF_RESULTS,
  MARKET_TYPE,
  matchTitle,
  PLATE,
  RESULT_COLOR,
  RESULT_IMG,
  SETTLE_RESULT,
  winLostColor,
} from "../core/utils";
import styles from "./settled.module.scss";
import { ResultDetailIcon, sportIcon } from "./match-result";

/** 拒单 / 取消原因弹窗 */
function CancelReason({ msg, onClose }: { msg: string | null; onClose: () => void }) {
  return (
    <CenterAlert visible={msg !== null} onClose={onClose}>
      <div className={styles.cancelContent}>
        <div className={styles.head}>CHI TIẾT</div>
        <div className={styles.content}>{msg}</div>
      </div>
    </CenterAlert>
  );
}

/** 提前结算明细弹窗 */
function CashOutInfo({ item, visible, onClose }: { item: OrderList; visible: boolean; onClose: () => void }) {
  return (
    <CenterAlert visible={visible} onClose={onClose}>
      <div className={styles.infoContent}>
        <ul className={styles.detail}>
          <li className={styles.item}>
            <p>Tiền cược thanh toán trước:</p>
            <p>{formatFloat(item.cashOutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền hoàn trả thanh toán trước:</p>
            <p>{formatFloat(item.cashOutPayoutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền cược ban đầu:</p>
            <p>{formatFloat(item.betAmount)}</p>
          </li>
        </ul>
      </div>
    </CenterAlert>
  );
}

/** 投注额 + 输赢（拒单 / 取消时不显示输赢） */
function Balance({ item }: { item: OrderList }) {
  const rejected = [2, 3].includes(item.betStatus);
  return (
    <div className={styles.balanceContent}>
      <div className={styles.contentItem}>
        <span className={styles.title}>Tiền cược</span>
        <span className={styles.amount}>{formatFloat(item.betAmount)}</span>
      </div>
      {rejected ? (
        <div className={styles.contentItem} />
      ) : (
        <div className={styles.contentItem}>
          <span className={styles.title}>Thắng/Thua</span>
          {item.winlossAmount === 0 ? (
            <span className={styles.amount}>{formatFloat(item.winlossAmount)}</span>
          ) : (
            <span className={styles.amount} style={{ color: winLostColor(item.winlossAmount > 0) }}>
              {item.winlossAmount > 0 ? "+" : ""}
              {formatFloat(item.winlossAmount)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** 结算结果图（赢 / 输 / 和 / 赢半 / 输半） */
function ResultImg({ status, className, halfClassName }: { status?: number; className: string; halfClassName: string }) {
  const img = status !== undefined ? RESULT_IMG[status] : undefined;
  if (!img) return null;
  return <img className={status !== undefined && HALF_RESULTS.includes(status) ? halfClassName : className} src={img.src} alt="" />;
}

// ---- 单关，对应 h5 settleSinglePanel + settleInfoItem ----

function SettleInfoItem({ item }: { item: OrderInfo }) {
  return (
    <li className={styles.infoItem}>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>
          <span>{MARKET_TYPE[item.market]} - </span>
          <span>{item.marketName}</span>
          {/* h5 这里取阶段名的写法有误，始终为空，保持一致 */}
          <span />
          {item.betScore && <span>({item.betScore})</span>}({PLATE[item.oddsType]})
        </span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>{item.tournamentName}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>Thời gian thi đấu: {formatDate(item.matchTime)}</span>
      </div>
      {item.settelScore && (
        <div className={styles.gameScore}>
          Kết quả: {item.settelScore}
          <ResultDetailIcon target={{ matchId: Number(item.eventId), sportId: item.sportId, matchName: item.matchName }} />
        </div>
      )}
    </li>
  );
}

export function SettleSinglePanel({ item }: { item: OrderList }) {
  const { matchName, createTime, sportId } = item.orderInfo[0];
  const [showInfo, setShowInfo] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const rejected = [2, 3].includes(item.betStatus);

  return (
    <div className={styles.settleItem}>
      <div className={styles.orderTop}>
        <div className={styles.matchTitle}>
          <div className={styles.titleIcon} style={{ alignItems: matchName.length < 31 ? "center" : undefined }}>
            <img className={styles.icon} src={sportIcon(sportId)} alt="" />
            <div className={styles.matchName}>{matchTitle(matchName)}</div>
          </div>
          <div className={styles.status} style={{ color: rejected ? "var(--color-red-2q)" : undefined }}>
            {BET_STATUS_TXT[item.betStatus]}
            {rejected && (
              <img
                src={tipsImg.src}
                className={styles.tipIcon}
                alt=""
                onClick={() => setCancelMsg((item.betStatus === 2 ? item.rejectReasonStr : item.orderInfo[0].cancelReasonName) ?? "")}
              />
            )}
          </div>
        </div>
        <ul className={styles.infoCon}>
          {item.orderInfo.map((info, index) => (
            <SettleInfoItem key={index} item={info} />
          ))}
          {!rejected && <ResultImg status={item.winloseStatus} className={styles.statusIcon} halfClassName={styles.halfStatusIcon} />}
        </ul>
      </div>

      <Balance item={item} />

      <div className={styles.betBtnArea}>
        <div className={`${styles.betInfo} ${item.cashOutCount > 0 ? styles.cashOutLine : ""}`}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <div className={styles.orderItem}>Thời gian đặt cược: {formatDate(createTime, true)}</div>
          {item.cashOutCount > 0 && (
            <div className={styles.cashOut} onClick={() => setShowInfo(true)}>
              <p>Chi tiết thanh toán trước</p>
              <img className={styles.more} src={moreImg.src} alt="" />
            </div>
          )}
        </div>
      </div>
      <CancelReason msg={cancelMsg} onClose={() => setCancelMsg(null)} />
      <CashOutInfo item={item} visible={showInfo} onClose={() => setShowInfo(false)} />
    </div>
  );
}

// ---- 串关，对应 h5 settleCollusionPanel + teamInfoItem ----

function TeamInfoItem({ item }: { item: OrderInfo }) {
  return (
    <li className={styles.teamInfo}>
      <span className={styles.mainTitle} style={{ alignItems: item.matchName.length < 50 ? "center" : undefined }}>
        <img className={styles.icon} src={sportIcon(item.sportId)} alt="" />
        <p>{matchTitle(item.matchName)}</p>
      </span>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>
          <span>
            {MARKET_TYPE[item.market]} - {item.marketName}
          </span>
          {/* h5 这里取阶段名的写法有误，始终为空，保持一致 */}
          <span />
          {item.betScore && <span>({item.betScore})</span>}({PLATE[item.oddsType]})
        </span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>{item.tournamentName}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>Thời gian thi đấu: {formatDate(item.matchTime)}</span>
      </div>
      {item.settelScore && (
        <div className={styles.teamScore}>
          Kết Quả: {item.settelScore}
          <ResultDetailIcon target={{ matchId: item.matchId, sportId: item.sportId, matchName: item.matchName }} />
        </div>
      )}
      <p className={styles.result} style={{ color: item.settleResult !== undefined ? RESULT_COLOR[item.settleResult] : undefined }}>
        {item.settleResult !== undefined ? SETTLE_RESULT[item.settleResult] : ""}
      </p>
    </li>
  );
}

export function SettleCollusionPanel({ item }: { item: OrderList }) {
  const { createTime } = item.orderInfo[0];
  const [showInfo, setShowInfo] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const rejected = [2, 3].includes(item.betStatus);

  return (
    <div className={styles.collusionSettleItem}>
      <div className={styles.orderTop}>
        <div className={styles.colMatchTitle}>
          <div className={styles.titleTxt}>Cược xiên: {item.betType}</div>
          <div className={styles.colStatus} style={{ color: rejected ? "var(--color-red-2q)" : undefined }}>
            {BET_STATUS_TXT[item.betStatus]}
            {rejected && (
              <img
                src={tipsImg.src}
                className={styles.tipIcon}
                alt=""
                onClick={() => setCancelMsg((item.betStatus === 2 ? item.rejectReasonStr : item.orderInfo.find((el) => !!el.cancelReasonName)?.cancelReasonName) ?? "")}
              />
            )}
          </div>
        </div>
        <ul className={styles.collusionInfoCon}>
          {item.orderInfo.map((info, index) => (
            <TeamInfoItem item={info} key={index} />
          ))}
        </ul>
      </div>

      <Balance item={item} />

      <div className={styles.colBetBtnArea}>
        <div className={styles.betInfo}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <div className={styles.orderItem}>Thời gian đặt cược: {formatDate(createTime, true)}</div>
        </div>
        {!rejected && <ResultImg status={item.winloseStatus} className={styles.resImg} halfClassName={styles.halfResImg} />}
      </div>
      {item.cashOutCount > 0 && (
        <div className={styles.colCashOut} onClick={() => setShowInfo(true)}>
          <p>Chi tiết thanh toán trước</p>
          <img className={styles.more} src={moreImg.src} alt="" />
        </div>
      )}
      <CashOutInfo item={item} visible={showInfo} onClose={() => setShowInfo(false)} />
      <CancelReason msg={cancelMsg} onClose={() => setCancelMsg(null)} />
    </div>
  );
}
