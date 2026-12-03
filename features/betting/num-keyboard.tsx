"use client";

import type { ReactNode } from "react";
import keyboardImg from "@/assets/h5/sports/img/SportsList/keyboard.png";
import { useBetStore } from "./store";

const NUMBERS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "00"],
];

/**
 * 按键后的新金额，对应 h5 components/KeyBoardInput 的 changeValueWrap：
 * X 删一位，MAX 填上限；最多两位小数，超过上限时取上限
 */
export function nextValue(value: string, key: string, smax: number): string | null {
  if (key === "X") return value.slice(0, -1);
  if (key === "MAX") return String(smax);
  if (value.includes(".") && key === ".") return null;
  const raw = value + key;
  const [int, dec] = raw.split(".");
  if (dec === undefined) return Number(raw) <= smax ? int : String(smax);
  if (int === "") return null;
  return Number(raw) <= smax ? `${int}.${dec.slice(0, 2)}` : String(smax);
}

/**
 * 金额输入框 + 自带数字键盘（不弹系统键盘），对应 h5 Betting/NumKeyBoard + components/KeyBoardInput。
 * betKey：单关为投注项的 betKey，批量为 batchInput，串关为组合的 sn
 */
export function NumKeyBoard({ betKey, smin = 0, smax = 0, label }: { betKey: string; smin?: number; smax?: number; label?: ReactNode }) {
  const value = useBetStore((s) => {
    if (s.isSelectSeries) return s.sosList.find((el) => String(el.sn) === betKey)?.betAmount ?? "";
    if (betKey === "batchInput") return s.batchInput;
    return s.betAmountValueList.find((el) => el.betKey === betKey)?.amountValue ?? "";
  });
  const showKeyboard = useBetStore((s) => s.showKeyboardBetKey === betKey);
  const setShowKeyboardBetKey = useBetStore((s) => s.setShowKeyboardBetKey);
  const updateItemBetAmount = useBetStore((s) => s.updateItemBetAmount);

  const press = (key: string) => {
    const next = nextValue(value, key, smax);
    if (next !== null) updateItemBetAmount({ betKey, amountValue: next });
  };

  return (
    <div className="keyboard-money-container">
      <div className={`straight-fund-all betKey${showKeyboard ? " straight-fund-all-active" : ""}`} onClick={() => setShowKeyboardBetKey(betKey)}>
        {label}
        <div className={`bet-money${showKeyboard ? " bet-money-active" : ""}`}>
          <input className="bet-money-input" readOnly value={value} placeholder={`Giới hạn cược: ${smin}~${smax}`} maxLength={10} />
        </div>
      </div>

      {showKeyboard && <KeyPad onPress={press} onCollapse={() => setShowKeyboardBetKey("")} />}
    </div>
  );
}

/** 数字键盘本体（1-9 . 0 00、X、MAX、收起），投注单和注单页的提前结算共用 */
export function KeyPad({ onPress, onCollapse }: { onPress: (key: string) => void; onCollapse: () => void }) {
  return (
    <div className="num-keyboard">
      <div className="num-key">
        {NUMBERS.map((row, i) => (
          <div className="col-key" key={i}>
            {row.map((num) => (
              <div key={num} className="row-key" onClick={() => onPress(num)}>
                {num}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="fast-key">
        <div className="row-fast">
          <div className="fast-item" onClick={() => onPress("X")}>
            X
          </div>
        </div>
        <div className="row-fast">
          <div className="fast-item max" onClick={() => onPress("MAX")}>
            MAX
          </div>
        </div>
        <div className="row-fast">
          <div className="fast-item expend" onClick={onCollapse}>
            <img src={keyboardImg.src} className="keyboard-icon" alt="" />
          </div>
        </div>
      </div>
    </div>
  );
}
