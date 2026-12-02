"use client";

import { useEffect, type ReactNode } from "react";
import toast from "react-hot-toast";
import betLimitAlert from "@/assets/h5/sports/img/betLimit-alert.jpg";
import { GameList } from "./game-list";
import { useGameQuery } from "./use-game-query";
import styles from "./games-view.module.scss";

/**
 * /games 页面：地址栏带 category + supplier 时显示厂商游戏列表，否则显示大厅（lobby 由服务端渲染后传入）。
 * 对应 h5 pages/game/index.tsx
 */
export function GamesView({ lobby }: { lobby: ReactNode }) {
  const { isListPage } = useGameQuery();

  // 大厅与列表切换时回到顶部
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [isListPage]);

  return <div className={styles.gamesPage}>{isListPage ? <GameList /> : lobby}</div>;
}

/** 从体育页因维护跳转过来时（?showMaintenance=true）的提示 */
export function MaintenanceToast() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("showMaintenance") !== "true") return;
    toast(
      <div className={styles.toastContent}>
        <img src={betLimitAlert.src} alt="" />
        <span>Sảnh Thể Thao 2Q đang bảo trì</span>
      </div>,
      { className: styles.toast, duration: 4000, icon: null },
    );
    window.history.replaceState(null, "", url.pathname);
  }, []);
  return null;
}
