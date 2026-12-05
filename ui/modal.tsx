"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import closeImg from "@/assets/h5/common/img/close.png";
import errTip from "@/assets/h5/common/svg/errTip.svg";
import styles from "./modal.module.scss";

/**
 * 命令式提示弹窗，对应 h5 的 MyModal.alert（原实现基于 antd-mobile Modal）。
 * - 传 autoClose 时是无按钮的自动关闭提示
 * - 否则带一个确认按钮
 */
export type AlertConfig = {
  icon?: ReactNode;
  subTitle?: string | null;
  confirmText?: string | null;
  /** 自动关闭的毫秒数 */
  autoClose?: number;
  closeOnMaskClick?: boolean;
  /** 右上角显示关闭按钮（点它关闭时不触发 onConfirm） */
  hasCloseIcon?: boolean;
  /** 只在点确认按钮时触发，先于 onClose */
  onConfirm?: () => void;
  onClose?: () => void;
};

type Entry = { id: number; message: ReactNode; config: AlertConfig; resolve: () => void };

let entries: Entry[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function close(id: number) {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  entries = entries.filter((e) => e.id !== id);
  emit();
  entry.config.onClose?.();
  entry.resolve();
}

export function alertModal(message: ReactNode, config: AlertConfig = {}): Promise<void> {
  return new Promise((resolve) => {
    const id = ++seq;
    entries = [...entries, { id, message, config, resolve }];
    emit();
    if (config.autoClose) setTimeout(() => close(id), config.autoClose);
  });
}

const EMPTY: Entry[] = [];

/** 挂在布局里，负责把弹窗渲染出来 */
export function ModalHost() {
  const list = useSyncExternalStore(subscribe, () => entries, () => EMPTY);
  return list.map(({ id, message, config }) => {
    const maskClosable = config.autoClose ? (config.closeOnMaskClick ?? true) : false;
    return (
      <div key={id} className={styles.mask} onClick={maskClosable ? () => close(id) : undefined}>
        <div className={styles.body} role="alertdialog" aria-modal onClick={(e) => e.stopPropagation()}>
          {config.hasCloseIcon && <img className={styles.closeImg} src={closeImg.src} alt="close" onClick={() => close(id)} />}
          <div className={styles.icon}>{config.icon ?? <img src={errTip.src} alt="" />}</div>
          {config.subTitle && <div className={styles.subTitle}>{config.subTitle}</div>}
          <div className={styles.text}>{message}</div>
          {!config.autoClose && (
            <button
              type="button"
              className={styles.btn}
              onClick={() => {
                config.onConfirm?.();
                close(id);
              }}
            >
              {config.confirmText ?? "确定"}
            </button>
          )}
        </div>
      </div>
    );
  });
}
