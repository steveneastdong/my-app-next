"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import closeImg from "@/assets/h5/sports/notes/close.png";
import copyImg from "@/assets/h5/sports/notes/copy.svg";
import warningImg from "@/assets/h5/sports/notes/warning.svg";
import { copyToClipboard } from "../core/utils";
import styles from "./common.module.scss";

/** h5 设计稿 px → 随屏幕缩放的长度（与 scripts/postcss-h5-px 相同），用于行内样式 */
export const h5px = (px: number) => `calc(${px} * var(--h5-px))`;

const sizeStyle = (width?: number, height?: number): CSSProperties => {
  if (!width && !height) return { width: "100%" };
  return { ...(width ? { width: h5px(width) } : {}), ...(height ? { height: h5px(height) } : {}) };
};

/** 蓝色主按钮，对应 h5 components/SubmitButton */
export function SubmitButton({
  text,
  onClick,
  disabled,
  width,
  height,
  className = "",
}: {
  text: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={`${styles.submitButton} ${disabled ? `${styles.isDisabled} isDisabled` : ""} ${className}`}
      style={sizeStyle(width, height)}
      onClick={(e: MouseEvent) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {text}
    </div>
  );
}

/** 外观同 SubmitButton 的站内链接（可预取目标页） */
export function LinkButton({ href, text, width }: { href: string; text: ReactNode; width?: number }) {
  return (
    <Link href={href} className={`${styles.submitButton} ${styles.linkButton}`} style={sizeStyle(width)}>
      {text}
    </Link>
  );
}

/** 浅蓝次按钮，对应 h5 components/CancelButton */
export function CancelButton({ text, onClick, disabled, width, height }: { text: ReactNode; onClick?: () => void; disabled?: boolean; width?: number; height?: number }) {
  return (
    <div className={`${styles.cancelButton} ${disabled ? styles.isDisabled : ""}`} style={sizeStyle(width, height)} onClick={onClick}>
      {text}
    </div>
  );
}

/**
 * 居中弹窗（白底圆角），传 onClose 时右上角显示关闭按钮，对应 h5 components/CenterAlert（antd-mobile CenterPopup）。
 * 与 antd-mobile 一样挂到 body 上，盖住底部导航
 */
export function CenterAlert({ visible, onClose, className = "", children }: { visible: boolean; onClose?: () => void; className?: string; children: ReactNode }) {
  if (!visible) return null;
  return createPortal(
    <div className={`h5-portal ${styles.mask}`}>
      <div className={`${styles.alertPanel} ${className}`} role="dialog" aria-modal>
        {onClose && <img className={styles.closeBtn} src={closeImg.src} alt="close" onClick={onClose} />}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** 暂无注单，对应 h5 notes/component/sports/noData */
export function NoData() {
  return (
    <div className={styles.noData}>
      <img src={warningImg.src} alt="warning" />
      <p className={styles.txt}>Chưa có đơn cược nào </p>
      <LinkButton href="/sports" text="CƯỢC NGAY" width={300} />
    </div>
  );
}

/** 可复制的文本（如注单号），对应 h5 components/CopyComponent */
export function CopyText({ title, content, showTxt }: { title?: string; content: string | number; showTxt?: string }) {
  return (
    <div className={styles.copyItem}>
      {title && <span className={styles.title}>{title}:</span>}
      <i className={styles.ellipsis}>{showTxt ?? content}</i>
      <img
        src={copyImg.src}
        alt="icon"
        onClick={() => {
          copyToClipboard(content);
          toast.success("Sao chép thành công");
        }}
      />
    </div>
  );
}

/**
 * 列表底部：加载中 / 没有更多 / 加载失败（点“Thử lại”重试），对应 h5 antd-mobile InfiniteScrollContent。
 * ref 挂在这一行上，作为滚到底加载下一页的哨兵（usePagedList 的 sentinel）
 */
export function ListFooter({ ref, noMore, error, onRetry }: { ref?: Ref<HTMLDivElement>; noMore: boolean; error?: boolean; onRetry?: () => void }) {
  return (
    <div ref={ref} className={styles.loadMore}>
      {error ? (
        <>
          <span>Tải dữ liệu thất bại</span>
          <a className={styles.retry} onClick={onRetry}>
            Thử lại
          </a>
        </>
      ) : noMore ? (
        <span>--- Không còn thông tin nào khác ---</span>
      ) : (
        <>
          <span>đang tải</span>
          <span className={styles.dots}>
            <i />
            <i />
            <i />
          </span>
        </>
      )}
    </div>
  );
}

/**
 * 滚动到底时调用 loadMore（用于未结算列表：加大条数重新拉取）。
 * loadMore 返回 Promise，加载中不会重复触发；version（如已加载条数）变化时重新观察，底部仍在视口内（内容不满一屏）时继续加载
 */
export function LoadMore({ hasMore, loadMore, version }: { hasMore: boolean; loadMore: () => Promise<unknown>; version: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(loadMore);
  useEffect(() => {
    latest.current = loadMore;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasMore) return;
    let loading = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || loading) return;
        loading = true;
        latest
          .current()
          .catch(() => {})
          .finally(() => (loading = false));
      },
      { rootMargin: "250px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, version]);

  return <ListFooter ref={ref} noMore={!hasMore} />;
}
