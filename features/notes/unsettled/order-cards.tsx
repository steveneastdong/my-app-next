"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import tipWaiting from "@/assets/h5/common/svg/waiting.svg";
import defaultSport from "@/assets/h5/common/img/defaultSport.png";
import backImg from "@/assets/h5/sports/notes/back.svg";
import moreImg from "@/assets/h5/sports/notes/more.svg";
import settingImg from "@/assets/h5/sports/notes/setting.svg";
import { useHydrated } from "@/lib/h5/hooks";
import { sportImg } from "@/features/sports/core/constants";
import { ParlaySlider, parlayInitial, PartialSlider, partialInitial, ReserveSlider, reserveInitial } from "./amount-slider";
import { CancelButton, CopyText, SubmitButton } from "../shared/common";
import { InfoItem, TeamInfoItem } from "./order-info";
import { useNotesStore } from "../core/store";
import type { CashOutPrice, OrderList } from "../core/types";
import { advanceSettlement, BET_STATUS_TXT, calculateStake, formatDate, formatFloat, getOriginalInputAmount, matchTitle, singleWinAmount } from "../core/utils";
import styles from "./order-cards.module.scss";

export type PreDetail = { cashOutAmount: number; cashOutPayoutAmount: number; betAmount: number; leftTimes: number };

/** 卡片上的操作交给列表处理（弹确认框、发请求），对应 h5 通过 PubSub 发出的事件 */
export type CardActions = {
  /** 提前结算：preValue 为部分提前结算的金额；book 表示已有预约，需先确认取消预约 */
  preSettle: (p: { order: OrderList; price: CashOutPrice; preValue?: number; book: boolean }) => void;
  /** 预约提前结算 */
  reserve: (p: { order: OrderList; price: CashOutPrice; appointPre: number; appointVal: number }) => void;
  cancelReserve: (order: OrderList) => void;
  showDetail: (d: PreDetail) => void;
};

type CardProps = { item: OrderList; price: CashOutPrice; maxTimes: number; pending: boolean; actions: CardActions };

/** 预约 / 部分结算面板的开关：列表要求收起所有面板（panelSeq 变化）时自动关闭，对应 h5 showPanel */
function useReservePanel() {
  const panelSeq = useNotesStore((s) => s.panelSeq);
  const [openAt, setOpenAt] = useState<number | null>(null);
  const open = openAt === panelSeq;
  return [open, (next: boolean) => setOpenAt(next ? panelSeq : null)] as const;
}

/** 单关预约的初值（投注额、期望返还），与 ReserveSlider 挂载时显示的一致 */
function appointInitial(price: CashOutPrice, item: OrderList) {
  const { bet, ret } = reserveInitial(price, item);
  return { pre: Number(bet.text), val: Number(ret.text), outOfRange: false };
}

/** 下单时间（与时区有关，水合后再显示） */
function BetTime({ time, className }: { time: number; className: string }) {
  const hydrated = useHydrated();
  return <div className={className}>Thời gian đặt cược: {hydrated ? formatDate(time, true) : ""}</div>;
}

/** 提前结算处理中：按钮显示“ĐANG XỬ LÝ”并禁用，设置按钮变灰 */
function PendingCashOutBar({ open }: { open: boolean }) {
  return (
    <div className={styles.bottomContentSettle}>
      <SubmitButton
        className={styles.disSubmit}
        text={
          <div className={styles.disLabel}>
            <img className={styles.waiting} src={tipWaiting.src} alt="" />
            ĐANG XỬ LÝ
          </div>
        }
      />
      <div className={styles.bottomContentSetting}>
        <img src={(open ? backImg : settingImg).src} alt="" style={{ opacity: 0.6 }} />
      </div>
    </div>
  );
}

/** 提前结算按钮 + 设置按钮（展开 / 收起预约面板） */
function CashOutBar({ open, booked, text, disabled, onSettle, onToggle }: {
  open: boolean;
  booked: boolean;
  text: string;
  disabled?: boolean;
  onSettle: () => void;
  onToggle: () => void;
}) {
  return (
    <div className={styles.bottomContentSettle}>
      <SubmitButton className={styles.submitBtn} disabled={disabled} onClick={onSettle} text={text} />
      <div className={styles.bottomContentSetting} onClick={onToggle}>
        <img src={(open ? backImg : settingImg).src} alt="" />
        {booked && <i>(Đã hẹn)</i>}
      </div>
    </div>
  );
}

/** “Chi tiết thanh toán trước”：已部分提前结算过的注单，点开看明细 */
function PreSettleDetailLink({ item, maxTimes, onShow }: { item: OrderList; maxTimes: number; onShow: CardActions["showDetail"] }) {
  if (item.cashOutAmount <= 0) return null;
  return (
    <div
      className={styles.preSettle}
      onClick={() =>
        onShow({
          cashOutAmount: item.cashOutAmount,
          cashOutPayoutAmount: item.cashOutPayoutAmount,
          betAmount: item.betAmount,
          leftTimes: maxTimes > 0 ? maxTimes - item.cashOutCount : 0,
        })
      }
    >
      <p>Chi tiết thanh toán trước</p>
      <img className={styles.more} src={moreImg.src} alt="" />
    </div>
  );
}

/** 未结算单关注单，对应 h5 unSettle/singlePanel */
export function SingleCard({ item, price, maxTimes, pending, actions }: CardProps) {
  const [open, setOpen] = useReservePanel();
  const [tab, setTab] = useState<"pre" | "appointment">("pre");
  const smis = price.smis ?? 0;
  const [preValue, setPreValue] = useState(() => partialInitial(price, item));
  const [appoint, setAppoint] = useState(() => appointInitial(price, item));

  const info = item.orderInfo[0];
  const leftTimes = maxTimes - item.cashOutCount;
  const booked = (price.rcs ?? 0) > 0;
  const canReserve = Number(calculateStake(item.betAmount, item)) >= smis;
  const settleText = advanceSettlement(item, price);

  const toggle = () => {
    if (leftTimes <= 0) return void toast.error("Đã hết số lần thanh toán trước", { id: "maxTimes" });
    if (!canReserve && !open) return void toast.error(`Chỉ áp dụng cho các đơn cược trên ${smis}`, { id: "reserve" });
    if (!open) {
      // 打开面板时滑块重新挂载，金额回到初值
      setPreValue(partialInitial(price, item));
      setAppoint(appointInitial(price, item));
    }
    setOpen(!open);
  };

  const settle = () => {
    if (leftTimes <= 0) return void toast.error("Đã hết số lần thanh toán trước", { id: "maxCashOut" });
    actions.preSettle({ order: item, price, book: booked });
  };

  const appointDisabled = appoint.pre < smis || appoint.outOfRange;
  const submitAppoint = () => actions.reserve({ order: item, price, appointPre: appoint.pre, appointVal: appoint.val });

  return (
    <div className={styles.settleItem}>
      <div className={styles.orderTop}>
        <div className={styles.matchTitle}>
          <div className={styles.titleIcon}>
            <img className={styles.icon} src={sportImg(info.sportId) ?? defaultSport.src} alt="" />
            <div className={styles.matchName}>{matchTitle(info.matchName)}</div>
          </div>
          <div className={styles.status}>{BET_STATUS_TXT[item.betStatus]}</div>
        </div>
        <ul className={styles.infoCon}>
          {item.orderInfo.map((el, i) => (
            <InfoItem item={el} key={i} />
          ))}
        </ul>
      </div>

      <div className={styles.balanceContent}>
        <div className={styles.contentItem}>
          <span className={styles.title}>{item.cashOutAmount > 0 ? "Tiền cược còn lại" : "Tiền cược"}</span>
          <span className={styles.amount}>{formatFloat(getOriginalInputAmount(item))}</span>
        </div>
        <div className={styles.contentItem}>
          <span className={styles.title}>Có thể thắng</span>
          <span className={styles.amount}>{formatFloat(singleWinAmount(item))}</span>
        </div>
      </div>

      <div className={styles.betBtnArea}>
        <div className={styles.betInfo}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <BetTime time={info.createTime} className={styles.timeTxt} />
        </div>
        <PreSettleDetailLink item={item} maxTimes={maxTimes} onShow={actions.showDetail} />
        {!!price.amt && (
          <div className={styles.bottomContent}>
            {pending ? (
              <PendingCashOutBar open={open} />
            ) : (
              <CashOutBar open={open} booked={booked} disabled={open} text={`THANH TOÁN TRƯỚC: ${settleText}`} onSettle={settle} onToggle={toggle} />
            )}
            {open && (
              <div className={styles.reserveDetail}>
                <div className={styles.tabs}>
                  <div className={styles.tabHeader}>
                    {(
                      [
                        ["pre", "Thanh toán trước 1 phần"],
                        ["appointment", "Hẹn thanh toán trước"],
                      ] as const
                    ).map(([key, title]) => (
                      <div key={key} className={`${styles.tab} ${tab === key ? styles.tabActive : ""}`} onClick={() => setTab(key)}>
                        {title}
                      </div>
                    ))}
                  </div>
                  <div className={styles.tabItem} style={{ display: tab === "pre" ? undefined : "none" }}>
                    <PartialSlider price={price} item={item} onChange={setPreValue} />
                    <SubmitButton
                      disabled={preValue < smis}
                      className={styles.submitBtn}
                      text={`THANH TOÁN TRƯỚC: ${formatFloat((Number(settleText) * preValue) / getOriginalInputAmount(item))}`}
                      onClick={() => {
                        actions.preSettle({ order: item, price, preValue, book: booked });
                        setOpen(false);
                      }}
                    />
                  </div>
                  <div style={{ display: tab === "appointment" ? undefined : "none" }}>
                    <div className={styles.tips}>* Hệ thống sẽ tự động kết toán khi đạt số tiền cược và tiền thắng do bạn cài đặt.</div>
                    <ReserveSlider price={price} item={item} onChange={(pre, val, outOfRange) => setAppoint({ pre, val, outOfRange: !!outOfRange })} />
                    <div className={styles.btnCon}>
                      <SubmitButton disabled={appointDisabled} text={booked ? "SỬA ĐỔI" : "HẸN THANH TOÁN"} onClick={submitAppoint} />
                      <CancelButton text="HỦY" onClick={booked ? () => actions.cancelReserve(item) : toggle} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** 未结算串关注单，对应 h5 unSettle/collusionPanel */
export function ParlayCard({ item, price, maxTimes, pending, actions }: CardProps) {
  const [open, setOpen] = useReservePanel();
  const pmis = price.pmis ?? 0;
  const [appointVal, setAppointVal] = useState(() => Number(parlayInitial(price, item).text));

  const booked = (price.rcs ?? 0) > 0;
  const canReserve = pmis <= Number(calculateStake(item.betAmount, item));
  const lastCashOut = item.cashOutOrders?.at(-1);
  const showCancel = lastCashOut?.type === 1 && lastCashOut.orderStatus === 4;

  const toggle = () => {
    if (!canReserve && !open) return void toast.error(`Chỉ áp dụng cho các đơn cược trên ${pmis}`);
    if (!open) setAppointVal(Number(parlayInitial(price, item).text));
    setOpen(!open);
  };
  // 期望返还低于当前提前结算额时不能预约
  const btnDisabled = Number(advanceSettlement(item, price)) > appointVal;

  const submitAppoint = () => actions.reserve({ order: item, price, appointPre: item.betAmount, appointVal });

  return (
    <div className={styles.collusionSettleItem}>
      <div className={styles.orderTop}>
        <div className={styles.matchTitle}>
          <div className={styles.titleTxt}>Cược xiên {item.betType}</div>
          <div className={styles.status}>{BET_STATUS_TXT[item.betStatus]}</div>
        </div>
        <ul className={styles.collusionInfoCon}>
          {item.orderInfo.map((el, i) => (
            <TeamInfoItem item={el} key={i} />
          ))}
        </ul>
      </div>

      <div className={`${styles.balanceContent} ${styles.parlayBalance}`}>
        <div className={styles.contentItem}>
          <span className={styles.title}>Tiền cược</span>
          <span className={styles.amount}>{formatFloat(Number(calculateStake(item.betAmount, item)))}</span>
        </div>
        <div className={styles.contentItem}>
          <span className={styles.title}>Có thể thắng</span>
          <span className={styles.amount}>{item.maxWinAmount}</span>
        </div>
      </div>

      <div className={styles.betBtnArea}>
        <div className={styles.betInfo}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <BetTime time={item.orderInfo[0]?.createTime} className={styles.orderItem} />
        </div>
        <PreSettleDetailLink item={item} maxTimes={maxTimes} onShow={actions.showDetail} />
        {!!price.amt && (
          <div className={`${styles.bottomContent} ${styles.parlayBottom}`}>
            {pending ? (
              <PendingCashOutBar open={open} />
            ) : (
              <CashOutBar
                open={open}
                booked={booked}
                text={`THANH TOÁN TRƯỚC: ${advanceSettlement(item, price)}`}
                onSettle={() => actions.preSettle({ order: item, price, book: booked })}
                onToggle={toggle}
              />
            )}
            {open && (
              <div className={`${styles.reserveDetail} ${styles.parlayReserve}`}>
                <div className={styles.reserveTitle}>
                  <p>Hẹn thanh toán trước</p>
                  <span className={styles.line} />
                </div>
                <div className={styles.tips}>* Hệ thống sẽ tự động kết toán khi đạt số tiền cược và tiền thắng do bạn cài đặt.</div>
                <ParlaySlider
                  price={price}
                  order={item}
                  onChange={setAppointVal}
                />
                <div className={styles.btnCon}>
                  <SubmitButton disabled={btnDisabled} className={styles.btn} text={booked ? "SỬA ĐỔI" : "HẸN THANH TOÁN"} onClick={submitAppoint} />
                  {(!booked || showCancel) && <CancelButton text="HỦY" onClick={booked ? () => actions.cancelReserve(item) : toggle} />}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
