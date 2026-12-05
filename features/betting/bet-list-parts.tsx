"use client";

import { useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import walletBetSvg from "@/assets/h5/common/svg/walletBet.svg";
import loadingImg from "@/assets/h5/sports/img/loading.png";
import orderFailImg from "@/assets/h5/sports/img/order-fail.png";
import orderSuccessImg from "@/assets/h5/sports/img/order-success.png";
import orderFailSvg from "@/assets/h5/sports/svg/order-fail.svg";
import orderLoadingSvg from "@/assets/h5/sports/svg/order-loading.svg";
import orderSuccessSvg from "@/assets/h5/sports/svg/order-success.svg";
import { useWallet } from "@/domain/wallet";
import { formatFloat } from "@/domain/sports/odds";
import { sosLabel } from "./core/order-payload";
import { OrderStatus, type OrderStatusValue, type SosItem } from "@/domain/sports/bet-types";

/** 下单后的提示：处理中 → 成功 / 失败，对应 h5 BetList handleToast */
export function orderToast(promise: Promise<unknown>, title: string) {
  const content = (kind: "loading" | "success" | "fail", icon: { src: string }, text: string) => (
    <div className={`dialog-order dialog-order-${kind}`}>
      <div className="iconStarSvg">
        <img src={icon.src} alt="" />
      </div>
      <div className="dialog-text">
        <div className="dialog-text-title">{text}</div>
        <div className="dialog-text-content">{title}</div>
      </div>
    </div>
  );
  void toast
    .promise(
      promise,
      {
        loading: content("loading", orderLoadingSvg, "VÉ CƯỢC ĐANG XỬ LÝ"),
        success: content("success", orderSuccessSvg, "VÉ CƯỢC THÀNH CÔNG"),
        error: content("fail", orderFailSvg, "VÉ CƯỢC THẤT BẠI"),
      },
      { className: "fix-toast-container", style: { margin: 0, padding: 0 }, duration: 4000, icon: null },
    )
    .catch(() => {});
}

/** 合计金额：投注额和可赢额，对应 h5 BetList/BetAmount */
export function BetAmount({ bet, win }: { bet: number; win: number }) {
  return (
    <div className="total-amount">
      <div className="amount-item bit-amout">
        <p className="name">Tiền cược:</p>
        <p className="value capital">&nbsp;{bet.toFixed(2)}</p>
      </div>
      <div className="amount-item win-amout">
        <p className="name">Có thể thắng: </p>
        <p className="value capital">&nbsp;{win.toFixed(2)}</p>
      </div>
    </div>
  );
}

export function SubmitButton({ text, disabled, onClick }: { text: string; disabled?: boolean; onClick: () => void }) {
  return (
    <div
      className={`bet-submit-button${disabled ? " isDisabled" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {text}
    </div>
  );
}

/** 底部弹出层：打开时滑入，关闭时滑出后再卸载（原来是 antd-mobile Popup） */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const [rendered, setRendered] = useState(visible);
  if (visible && !rendered) setRendered(true);
  if (!rendered) return null;
  return (
    <div className={`popup-bet${visible ? "" : " popup-bet-leaving"}`}>
      <div className="popup-bet-mask" onClick={onClose} />
      <div className="popup-bet-body" onAnimationEnd={() => !visible && setRendered(false)}>
        {children}
      </div>
    </div>
  );
}

/** 投注单顶部：未提交时是注数、余额和单关 / 串关切换，提交后是提交状态和金额合计 */
export function BetListTitle({
  orderStatus,
  betCount,
  isSelectSeries,
  onSelectSeries,
  bet,
  win,
  orderSosList,
}: {
  orderStatus: OrderStatusValue;
  betCount: number;
  isSelectSeries: boolean;
  onSelectSeries: (value: boolean) => void;
  bet: number;
  win: number;
  orderSosList: SosItem[];
}) {
  const balance = useWallet((s) => s.balance);
  return orderStatus === OrderStatus.Initial ? (
    <div className="popup-title">
      <div className="popup-title-container">
        <div className="popup-left-container">
          <span className="popup-left-container-line" />
          <span className="cart-number">{betCount}</span>
          <span className="popup-left-title">Vé Cược</span>
        </div>
        <div className="popup-right-container">
          <img className="wallet-icon" src={walletBetSvg.src} alt="" />
          <div className="available-amount">{formatFloat(balance)}</div>
        </div>
      </div>
      <div className="bet-tabs">
        {[
          { key: false, title: "Cược Đơn" },
          { key: true, title: "Cược Xiên" },
        ].map((tab) => (
          <div key={tab.title} className="bet-tabs-wrapper">
            <div className={`bet-tabs-tab${isSelectSeries === tab.key ? " bet-tabs-tab-active" : ""}`} onClick={() => onSelectSeries(tab.key)}>
              {tab.title}
            </div>
          </div>
        ))}
      </div>
    </div>
  ) : (
    <div className="popup-title popup-title-confirm">
      <div className="popup-title-container">
        <div className="popup-left-container">
          <span className="popup-left-container-line" />
          {orderStatus === OrderStatus.Confirm ? (
            <>
              <span className="popup-left-confirm">Đang xác nhận</span>
              <img className="popup-left-loading" src={loadingImg.src} alt="" />
            </>
          ) : orderStatus === OrderStatus.SubmitError ? (
            <>
              <span className="popup-left-order-fail">Gửi đơn thất bại</span>
              <img className="popup-left-img-order-success" src={orderFailImg.src} alt="" />
            </>
          ) : (
            <>
              <span className="popup-left-order-success">Đã gửi đơn</span>
              <img className="popup-left-img-order-success" src={orderSuccessImg.src} alt="" />
            </>
          )}
        </div>
      </div>
      <div className="bet-amount-wrap">
        <BetAmount bet={bet} win={win} />
        {isSelectSeries && (
          <div className="bet-amount-wrap-orderList">
            {orderSosList.map((el, i) => (
              <div className="bet-amount-wrap-orderList-item" key={i}>
                <span className="bet-amount-item-mty-left">{sosLabel(el, el.idx ?? i + 1)}</span>
                <div className="bet-amount-item-mty">
                  <span>@{el.sodd.toFixed(2)}</span>
                  <span>{(Number(el.betAmount) * (el.sodd - el.in)).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
