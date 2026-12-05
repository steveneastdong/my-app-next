"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useLockBodyScroll } from "@/lib/hooks";
import { formatFloat } from "../core/utils";
import styles from "./filter-kit.module.scss";

/** 已结算 / 游戏注单共用的小组件：日期滚轮、加载圈、筛选图标、输赢金额 */

const pad = (n: number) => String(n).padStart(2, "0");

/** DD-MM-YYYY */
export const formatDay = (time: number) => {
  const d = new Date(time);
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
};

/** 两个月前的 0 点，对应 h5 dayjs().subtract(2, 'month').startOf('day') */
export const twoMonthsAgo = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());
};

/**
 * 时间筛选框里显示的文字，对应 h5 isSelectDateActive：
 * 与快捷项完全相同时显示快捷项；正好 7 天显示“7 ngày trước”；相差整月且同一天显示“1 tháng trước”；否则显示日期区间
 */
export function dateRangeLabel(start: number, end: number, options: { txt: string; time: [number, number] }[]) {
  if (!start && !end) return null;
  const found = options.find((el) => el.time[0] === start && el.time[1] === end);
  if (found) return found.txt;

  const d1 = new Date(start);
  const d2 = new Date(end);
  if (Math.trunc((end - start) / 86400000) + 1 === 7) return options[2]?.txt;
  const months = (d2.getFullYear() - d1.getFullYear()) * 12 + d2.getMonth() - d1.getMonth();
  if (months >= 1 && d1.getDate() === d2.getDate() && end >= start) return options[3]?.txt;
  return `${formatDay(start)} - ${formatDay(end)}`;
}

/** 加载圈，对应 antd-mobile SpinLoading */
export function Spin({ size, primary }: { size?: number; primary?: boolean }) {
  return (
    <svg className={`${styles.spin} ${primary ? styles.spinPrimary : ""}`} style={size ? { width: size, height: size } : undefined} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="40" fill="transparent" strokeWidth="15" strokeLinecap="round" />
    </svg>
  );
}

/** 筛选图标，对应 h5 enums/svg Filter */
export function FilterIcon({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <svg className={className} onClick={onClick} viewBox="0 0 26 26" fill="var(--color-xnah-title)" xmlns="http://www.w3.org/2000/svg">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.16699 5.41406C2.16699 3.61914 3.62207 2.16406 5.41699 2.16406H20.5837C22.3786 2.16406 23.8337 3.61914 23.8337 5.41406V6.68326C23.8337 7.54522 23.4912 8.37186 22.8817 8.98136L16.5676 15.2955C16.3645 15.4987 16.2503 15.7742 16.2503 16.0615V18.6C16.2503 19.4619 15.9079 20.2886 15.2984 20.898L12.9129 23.2835C11.7458 24.4506 9.75033 23.624 9.75033 21.9736V16.0615C9.75033 15.7742 9.63619 15.4987 9.43303 15.2955L3.1189 8.98136C2.5094 8.37186 2.16699 7.54522 2.16699 6.68326V5.41406Z"
      />
    </svg>
  );
}

/** 输赢金额：赢绿（带 +）、输红、0 蓝，对应 h5 components/WinLostComponent */
export function WinLost({ className, winLost }: { className?: string; winLost?: number }) {
  const v = winLost ?? NaN;
  const color = v > 0 ? "var(--color-green-2q)" : v < 0 ? "var(--color-red-2q)" : "var(--color-blue-2q)";
  return (
    <span className={className} style={{ color }}>
      {v > 0 ? "+" : ""}
      {formatFloat(winLost)}
    </span>
  );
}

// ---- 筛选弹窗里的时间选择，已结算 / 游戏注单共用 ----

type TimeOption = { id: number; txt: string; time: [number, number] };

/**
 * 筛选弹窗里待确认的起止时间（弹窗打开时挂载，用当前查询条件初始化）。
 * label 为下拉框里显示的文字（快捷项名或日期区间）
 */
export function useDraftRange(initial: [number, number], options: TimeOption[]) {
  const [[start, end], setRange] = useState(initial);
  return {
    start,
    end,
    label: dateRangeLabel(start, end, options),
    setRange,
    setStart: (t: number) => setRange(([, e]) => [t, e]),
    setEnd: (t: number) => setRange(([s]) => [s, t]),
  };
}

/**
 * 起止日期两格 + 各自的日期滚轮（开始日期最早两个月前；结束日期取当天 23:59:59，最早 endMin）。
 * 两个页面的弹窗样式不同，classes 传各自页面里同名的 selectTime / selecTimeItem / selecTimeLine
 */
export function DateRangeInputs({
  range,
  endMin,
  classes,
}: {
  range: ReturnType<typeof useDraftRange>;
  endMin: Date;
  classes: { readonly [key: string]: string };
}) {
  const [picker, setPicker] = useState<"start" | "end" | null>(null);
  const close = () => setPicker(null);
  return (
    <>
      <div className={classes.selectTime}>
        <div className={classes.selecTimeItem} onClick={() => setPicker("start")}>
          {formatDay(range.start)}
        </div>
        <div className={classes.selecTimeLine}>-</div>
        <div className={classes.selecTimeItem} onClick={() => setPicker("end")}>
          {formatDay(range.end)}
        </div>
      </div>
      <DatePicker
        title="Chọn thời gian"
        max={new Date()}
        min={twoMonthsAgo()}
        value={range.start}
        visible={picker === "start"}
        onClose={close}
        onConfirm={(date) => range.setStart(date.getTime())}
      />
      <DatePicker
        title="Chọn thời gian"
        max={new Date()}
        min={endMin}
        value={range.end}
        visible={picker === "end"}
        onClose={close}
        onConfirm={(date) => range.setEnd(new Date(date).setHours(23, 59, 59, 999))}
      />
    </>
  );
}

// ---- 日期滚轮，对应 antd-mobile DatePicker（年 / 月 / 日三列） ----

/** antd 选项高度 34px（真实像素） */
const ITEM_H = 34;

type Option = { value: number; label: string };

function Wheel({ options, index, onSelect }: { options: Option[]; index: number; onSelect: (i: number) => void }) {
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef({ y: 0, offset: 0 });

  const clamp = (i: number) => Math.min(options.length - 1, Math.max(0, i));
  const onDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, offset: -index * ITEM_H };
    setDrag(-index * ITEM_H);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (drag === null) return;
    setDrag(start.current.offset + e.clientY - start.current.y);
  };
  const onUp = (e: ReactPointerEvent) => {
    if (drag === null) return;
    const moved = Math.abs(e.clientY - start.current.y);
    setDrag(null);
    if (moved < 4) {
      // 轻点：选中点到的那一项
      const rect = e.currentTarget.getBoundingClientRect();
      const delta = Math.round((e.clientY - (rect.top + rect.height / 2)) / ITEM_H);
      onSelect(clamp(index + delta));
      return;
    }
    onSelect(clamp(Math.round(-drag / ITEM_H)));
  };

  const offset = drag ?? -index * ITEM_H;
  return (
    <div
      className={styles.column}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={(e) => onSelect(clamp(index + Math.sign(e.deltaY)))}
    >
      <div className={styles.wheel} style={{ transform: `translateY(${offset}px)`, transition: drag === null ? "transform 0.3s" : "none" }}>
        {options.map((el) => (
          <div key={el.value} className={styles.item}>
            {el.label}
          </div>
        ))}
      </div>
    </div>
  );
}

const range = (from: number, to: number): Option[] => Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: String(from + i) }));
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();

function PickerPanel({ title, min, max, value, onClose, onConfirm }: Omit<DatePickerProps, "visible">) {
  const [sel, setSel] = useState(() => {
    const t = Math.min(max.getTime(), Math.max(min.getTime(), value ?? Date.now()));
    const d = new Date(t);
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  });

  // 打开时禁止页面滚动
  useLockBodyScroll();

  const minY = min.getFullYear();
  const maxY = max.getFullYear();
  const mFrom = sel.y === minY ? min.getMonth() + 1 : 1;
  const mTo = sel.y === maxY ? max.getMonth() + 1 : 12;
  const dFrom = sel.y === minY && sel.m === min.getMonth() + 1 ? min.getDate() : 1;
  const dTo = sel.y === maxY && sel.m === max.getMonth() + 1 ? max.getDate() : daysIn(sel.y, sel.m);
  const years = range(minY, maxY);
  const months = range(mFrom, mTo);
  const days = range(dFrom, dTo);

  /** 改了年 / 月后把月、日收回可选范围 */
  const update = (next: { y: number; m: number; d: number }) => {
    const mf = next.y === minY ? min.getMonth() + 1 : 1;
    const mt = next.y === maxY ? max.getMonth() + 1 : 12;
    const m = Math.min(mt, Math.max(mf, next.m));
    const df = next.y === minY && m === min.getMonth() + 1 ? min.getDate() : 1;
    const dt = next.y === maxY && m === max.getMonth() + 1 ? max.getDate() : daysIn(next.y, m);
    setSel({ y: next.y, m, d: Math.min(dt, Math.max(df, next.d)) });
  };

  return (
    <div className={`h5-portal ${styles.pickerRoot}`}>
      <div className={styles.pickerMask} onClick={onClose} />
      <div className={styles.pickerBody} role="dialog" aria-modal>
        <div className={styles.header}>
          <a className={styles.headerButton} onClick={onClose}>
            Hủy
          </a>
          <div className={styles.headerTitle}>{title}</div>
          <a
            className={styles.headerButton}
            onClick={() => {
              onConfirm(new Date(sel.y, sel.m - 1, sel.d));
              onClose();
            }}
          >
            Xác nhận
          </a>
        </div>
        <div className={styles.view}>
          <Wheel options={years} index={years.findIndex((el) => el.value === sel.y)} onSelect={(i) => update({ ...sel, y: years[i].value })} />
          <Wheel options={months} index={sel.m - mFrom} onSelect={(i) => update({ ...sel, m: months[i].value })} />
          <Wheel options={days} index={sel.d - dFrom} onSelect={(i) => update({ ...sel, d: days[i].value })} />
          <div className={styles.viewMask}>
            <div className={styles.maskTop} />
            <div className={styles.maskMiddle} />
            <div className={styles.maskBottom} />
          </div>
        </div>
      </div>
    </div>
  );
}

type DatePickerProps = {
  visible: boolean;
  title: string;
  min: Date;
  max: Date;
  /** 打开时选中的日期，默认今天 */
  value?: number;
  onClose: () => void;
  /** 选中日期的 0 点 */
  onConfirm: (date: Date) => void;
};

/** 底部弹出的日期滚轮（年 / 月 / 日），对应 antd-mobile DatePicker + h5 datePickerTransaction 样式 */
export function DatePicker({ visible, ...props }: DatePickerProps) {
  // 与 antd-mobile 一样挂到 body 上，避免被列表区域的层级（z-index）盖住
  return visible ? createPortal(<PickerPanel {...props} />, document.body) : null;
}
