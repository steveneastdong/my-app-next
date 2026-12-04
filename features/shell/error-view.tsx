import type { ReactNode } from "react";
import styles from "./error-view.module.scss";

/** 出错页、404 页共用的界面：标题、说明和操作按钮（按钮由调用方传入） */
export function ErrorView({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className={styles.wrapper} role="alert">
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.desc}>{desc}</p>
      <div className={styles.actions}>{children}</div>
    </div>
  );
}

export const errorButton = styles.button;
export const errorButtonSecondary = `${styles.button} ${styles.secondary}`;
