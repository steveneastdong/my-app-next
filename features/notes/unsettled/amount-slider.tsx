"use client";

import { useRef, useState, type ReactNode } from "react";
import { KeyPad, nextValue } from "@/features/betting/num-keyboard";
import type { CashOutPrice, OrderList } from "../core/types";
import { advanceSettlement, formatFloat, getOriginalInputAmount, rebate, returnCalculate, returnCrossWinAmount, singleWinAmount } from "../core/utils";
import styles from "./amount-slider.module.scss";

/** 0~100 的百分比滑块，滑块上显示百分比，对应 h5 里 antd-mobile Slider 的用法 */
function PercentSlider({ value, onChange }: { value: number; onChange: (rate: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(value);
  const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

  const update = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const rate = Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 100);
    if (rate === last.current) return;
    last.current = rate;
    onChange(rate);
  };

  return (
    <div className={styles.slider}>
      <div
        ref={ref}
        className={styles.track}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = value;
          update(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e.clientX);
        }}
      >
        <div className={styles.fill} style={{ width: `${pct}%` }} />
        <div className={styles.thumb} style={{ left: `${pct}%` }}>
          <span className={styles.txt}>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

/** 标题行 + 只读金额框 + 滑块 + 自带数字键盘（点金额框展开 / 收起） */
function AmountField({
  title,
  hint,
  hintClass = "",
  text,
  percent,
  smax,
  disabled,
  placeholder,
  onSlide,
  onInput,
}: {
  title: string;
  hint: ReactNode;
  hintClass?: string;
  text: string;
  percent?: number;
  smax?: number;
  disabled?: boolean;
  placeholder?: string;
  onSlide?: (rate: number) => void;
  onInput?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  // 键盘输入的缓冲：每次展开键盘都从空开始输入
  const [buf, setBuf] = useState("");

  return (
    <div className={styles.field}>
      <span className={styles.betBalance}>
        <p>{title}</p>
        <p className={hintClass}>{hint}</p>
      </span>
      <span className={styles.inputCon}>
        <input
          readOnly
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onClick={() => {
            if (disabled) return;
            setBuf("");
            setOpen((v) => !v);
          }}
        />
      </span>
      {onSlide && percent !== undefined && <PercentSlider value={percent} onChange={onSlide} />}
      {open && onInput && (
        <div className={styles.keyBoardCon}>
          <KeyPad
            onPress={(key) => {
              const next = nextValue(buf, key, smax ?? 0);
              if (next === null) return;
              setBuf(next);
              onInput(next);
            }}
            onCollapse={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

const ratio = (value: number, min: number, max: number) => Math.trunc((Math.max(0, value - min) / (max > min ? max - min : max)) * 100);

/** 部分提前结算金额的初值：剩余全部投注额（不高于最低额时取最低额）；打开面板时父组件用它重置 */
export function partialInitial(price: CashOutPrice, item: OrderList) {
  const min = price.smis ?? 0;
  const max = getOriginalInputAmount(item);
  return max > min ? max : min;
}

/** 部分提前结算的金额，对应 h5 singlePanel/sliderInput：默认剩余全部投注额 */
export function PartialSlider({ price, item, onChange }: { price: CashOutPrice; item: OrderList; onChange: (value: number) => void }) {
  const min = price.smis ?? 0;
  const max = getOriginalInputAmount(item);
  const [text, setText] = useState(String(max));
  const [percent, setPercent] = useState(100);

  return (
    <AmountField
      title="Tiền cược"
      hint={`Giới hạn: ${formatFloat(min)} ~ ${formatFloat(max)}`}
      hintClass={styles.limit}
      text={text}
      percent={percent}
      smax={max}
      onSlide={(rate) => {
        const v = formatFloat(((max - min) * rate) / 100 + min);
        setPercent(rate);
        setText(v);
        onChange(Number(v));
      }}
      onInput={(v) => {
        setText(v);
        setPercent(ratio(Number(v), min, max));
        onChange(Number(v));
      }}
    />
  );
}

/** 单关预约的初值：已有预约（最近一笔状态 4）时回填预约的金额，否则投注额取全部、返还取当前提前结算额 */
export function reserveInitial(price: CashOutPrice, item: OrderList) {
  const min = price.smis ?? 0;
  const max = getOriginalInputAmount(item);
  const booked = item.cashOutOrders?.at(-1);
  if (booked?.orderStatus !== 4) return { bet: { text: String(max), percent: 100 }, ret: { text: advanceSettlement(item, price), percent: 0 } };
  const betValue = Number(booked.cashOutAmount);
  const returnMin = Number(advanceSettlement(item, price, betValue));
  const returnMax = returnCalculate(betValue, item);
  return {
    bet: { text: String(booked.cashOutAmount), percent: max === min ? 100 : Math.trunc(((booked.cashOutAmount - min) * 100) / (max - min)) },
    ret: { text: String(booked.expectPayoutAmount), percent: Math.trunc(((booked.expectPayoutAmount - returnMin) / (returnMax - returnMin)) * 100) },
  };
}

/**
 * 单关预约提前结算：投注额 + 期望返还，对应 h5 singlePanel/reserveSliderInput。
 * 已有预约（最近一笔状态 4）时回填预约的金额；返还的范围随投注额变化
 */
export function ReserveSlider({
  price,
  item,
  onChange,
}: {
  price: CashOutPrice;
  item: OrderList;
  onChange: (value: number, payout: number, outOfRange?: boolean) => void;
}) {
  const min = price.smis ?? 0;
  const max = getOriginalInputAmount(item);
  const booked = item.cashOutOrders?.at(-1);
  const isBooked = booked?.orderStatus === 4;

  const [bet, setBet] = useState(() => reserveInitial(price, item).bet);
  const betValue = Number(bet.text) || (isBooked ? booked.cashOutAmount : max);
  const returnMin = Number(advanceSettlement(item, price, betValue));
  const returnMax = returnCalculate(betValue, item);
  const [ret, setRet] = useState(() => reserveInitial(price, item).ret);

  /** 投注额变了：返还按单位返还重算，返还滑块归零 */
  const setBetValue = (text: string, percent: number) => {
    const payout = Number(rebate(Number(text), price.amt));
    setBet({ text, percent });
    setRet({ text: String(payout), percent: 0 });
    onChange(Number(text), payout);
  };

  return (
    <div className={styles.reserveCon}>
      <AmountField
        title="Tiền cược"
        hint={`Tiền có thể thắng khi tự động thanh toán: ${formatFloat(singleWinAmount(item))}`}
        hintClass={styles.winAmount}
        text={bet.text}
        percent={bet.percent}
        smax={max}
        onSlide={(rate) => setBetValue(formatFloat(((max - min) * rate) / 100 + min), rate)}
        onInput={(v) => setBetValue(v, ratio(Number(v), min, max))}
      />
      <AmountField
        title="Tiền hoàn trả"
        hint={`Giới hạn: ${formatFloat(returnMin)} ~ ${formatFloat(returnMax)}`}
        hintClass={styles.limit}
        text={ret.text}
        percent={ret.percent}
        smax={returnMax}
        onSlide={(rate) => {
          const text = formatFloat(((returnMax - returnMin) * rate) / 100 + returnMin);
          setRet({ text, percent: rate });
          onChange(Number(bet.text), Number(text));
        }}
        onInput={(v) => {
          if (!returnMin || !returnMax) return;
          const n = Number(v);
          setRet({ text: v, percent: n < returnMin ? 0 : Math.trunc(((n - returnMin) / (returnMax - returnMin)) * 100) });
          onChange(Number(bet.text), n, n < returnMin);
        }}
      />
    </div>
  );
}

/** 串关的前端可赢额：按串关类型展开所有组合累乘赔率，对应 h5 crossWinAmount */
function crossWinAmount(order: OrderList) {
  const odds = order.orderInfo.map((el) => el.oddsValue);
  const [type, count] = order.betType.split("*");
  const [size, flag] = type.split("x").map(Number);
  const combos = (arr: number[], k: number): number[][] =>
    k === 0 ? [[]] : arr.flatMap((v, i) => combos(arr.slice(i + 1), k - 1).map((rest) => [v, ...rest]));
  const all = flag === 1 ? combos(odds, size) : Array.from({ length: Math.max(0, odds.length - 1) }, (_, i) => combos(odds, i + 2)).flat();
  const sub = order.betAmount / Number(count);
  const total = all.reduce((sum, c) => sum + c.reduce((p, o) => p * (order.oddsType === 2 ? o + 1 : o), 1) * sub, 0);
  return formatFloat(total - order.betAmount);
}

/** 串关预约期望返还的初值：已有预约时回填，否则取最大可返还 */
export function parlayInitial(price: CashOutPrice, order: OrderList) {
  const min = Number(advanceSettlement(order, price));
  const max = Number(formatFloat(returnCrossWinAmount(order)));
  const booked = order.cashOutOrders?.at(-1);
  return booked?.orderStatus === 4
    ? { text: String(booked.expectPayoutAmount), percent: Math.round(((booked.expectPayoutAmount - min) / (max - min)) * 100) }
    : { text: String(max), percent: 100 };
}

/** 串关预约提前结算：只能设期望返还，对应 h5 collusionPanel/collusionSliderInput */
export function ParlaySlider({ price, order, onChange }: { price: CashOutPrice; order: OrderList; onChange: (payout: number) => void }) {
  const min = Number(advanceSettlement(order, price));
  const max = Number(formatFloat(returnCrossWinAmount(order)));
  const [state, setState] = useState(() => parlayInitial(price, order));

  return (
    <div className={styles.reserveCon}>
      <AmountField
        title="Tiền cược"
        hint={`Tiền có thể thắng khi tự động thanh toán: ${crossWinAmount(order)}`}
        hintClass={styles.winAmount}
        text=""
        disabled
        placeholder={formatFloat(order.betAmount)}
      />
      <AmountField
        title="Tiền hoàn trả"
        hint={`Giới hạn: ${formatFloat(min)} ~ ${formatFloat(max)}`}
        hintClass={styles.limit}
        text={state.text}
        percent={state.percent}
        smax={max}
        onSlide={(rate) => {
          const text = formatFloat(((max - min) * rate) / 100 + min);
          setState({ text, percent: rate });
          onChange(Number(text));
        }}
        onInput={(v) => {
          const n = Number(v);
          setState({ text: v, percent: n < min ? 0 : Math.trunc(((n - min) / (max - min)) * 100) });
          onChange(n);
        }}
      />
    </div>
  );
}
