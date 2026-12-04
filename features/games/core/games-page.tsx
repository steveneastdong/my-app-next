import type { ReactNode } from "react";
import styles from "./games-page.module.scss";

export function GamesPage({ children }: { children: ReactNode }) {
  return <div className={styles.gamesPage}>{children}</div>;
}
