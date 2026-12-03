import type { ReactNode } from "react";
import styles from "./games-page.module.scss";

/** 游戏大厅、厂商列表共用的页面容器（撑满一屏的纵向布局） */
export function GamesPage({ children }: { children: ReactNode }) {
  return <div className={styles.gamesPage}>{children}</div>;
}
