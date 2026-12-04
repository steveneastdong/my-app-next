"use client";

import { useState } from "react";
import downArrow from "@/assets/h5/sports/notes/downArrow.svg";
import { CancelButton, h5px, SubmitButton } from "../shared/common";
import { DateRangeInputs, useDraftRange } from "../shared/filter-kit";
import { BET_STATUS_CONFIG, timeOptions } from "../core/utils";
import styles from "./settled.module.scss";

export type Query = { time: [number, number]; status: number | null | undefined };
type TimeOption = ReturnType<typeof timeOptions>[number];

/** 筛选弹窗内容：打开时挂载，用当前条件初始化待选的时间和状态，点确认后才生效 */
export function FilterPanel({ query, options, onSubmit }: { query: Query; options: TimeOption[]; onSubmit: (q: Query) => void }) {
  const range = useDraftRange(query.time, options);
  const [status, setStatus] = useState(query.status);
  // h5 每次打开都显示“Vui lòng chọn”（选中的状态仍会提交），保持一致
  const [statusTxt, setStatusTxt] = useState<string>();
  const [showSelect, setShowSelect] = useState(false);
  const [showState, setShowState] = useState(false);

  const reset = () => {
    setStatus(undefined);
    setStatusTxt(undefined);
    range.setRange(options[0].time);
    setShowSelect(false);
    setShowState(false);
  };

  return (
    <div className={styles.myContent}>
      <p className={styles.title}>Hệ thống hỗ trợ kiểm tra lịch sử cược đến 60 ngày</p>
      <p className={styles.subTitle}>Thời gian đặt cược</p>
      <div className={`${styles.content} ${showSelect ? styles.contentActive : ""}`} style={{ marginBottom: 0 }}>
        <div className={styles.contentItem} onClick={() => setShowSelect((v) => !v)}>
          <span>{range.label ?? "Vui lòng chọn"}</span>
          <img className={`${styles.icon} ${showSelect ? styles.upIcon : ""}`} src={downArrow.src} alt="" />
        </div>
        {showSelect && (
          <div className={styles.selectArea}>
            {options.map((el) => (
              <span key={el.id} className={`${styles.selectItem} ${range.label === el.txt ? styles.select : ""}`} onClick={() => range.setRange(el.time)}>
                {el.txt}
              </span>
            ))}
            <DateRangeInputs range={range} endMin={new Date(new Date(range.start).setHours(0, 0, 0, 0))} classes={styles} />
          </div>
        )}
      </div>
      <p className={styles.subTitle}>Trạng thái đơn cược</p>
      <div className={styles.content}>
        <div className={styles.contentItem} onClick={() => setShowState((v) => !v)}>
          <span>{statusTxt ?? "Vui lòng chọn"}</span>
          <img className={`${styles.icon} ${showState ? styles.upIcon : ""}`} src={downArrow.src} alt="" />
        </div>
        {showState && (
          <span className={styles.dataPanel} style={{ height: h5px(254) }}>
            <ul className={styles.gameNames}>
              {BET_STATUS_CONFIG.map((el) => (
                <li
                  className={styles.nameItem}
                  key={String(el.value)}
                  onClick={() => {
                    setStatus(el.value);
                    setStatusTxt(el.label);
                    setShowState(false);
                  }}
                >
                  {el.label}
                </li>
              ))}
            </ul>
          </span>
        )}
      </div>
      <span className={styles.footer}>
        <SubmitButton text="XÁC NHẬN" onClick={() => onSubmit({ time: [range.start, range.end], status })} />
        <CancelButton text="ĐẶT LẠI" onClick={reset} />
      </span>
    </div>
  );
}
