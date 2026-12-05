"use client";

import type { ReactNode } from "react";
import { useBetStore } from "@/domain/sports/bet-store";
import { KeyPad, nextValue } from "@/ui/key-pad";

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
