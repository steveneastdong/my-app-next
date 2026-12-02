import type { Metadata } from "next";
import { Banner } from "@/features/games/banner";
import { GameProvider } from "@/features/games/context";
import { MaintenanceToast } from "@/features/games/games-view";
import { Sections } from "@/features/games/sections";
import { getLobbyData } from "@/features/games/server";
import { getShellData } from "@/features/shell/server";
import { WithHeader } from "@/features/shell/with-header";
import styles from "@/features/games/games-view.module.scss";

export const metadata: Metadata = { title: "Sảnh Game - 2Q" };

/**
 * 游戏大厅 /games：菜单、Banner、页头数据都在服务端取数并缓存，整页预渲染为静态 HTML。
 * 厂商游戏列表 /games?category=..&supplier=.. 由 next.config.ts 改写到 /games/list/...，不经过这里。
 */
export default async function GamesPage() {
  const [shell, lobby] = await Promise.all([getShellData(), getLobbyData()]);

  return (
    <GameProvider initialGames={lobby.games}>
      <MaintenanceToast />
      <div className={styles.gamesPage}>
        <WithHeader data={shell}>
          <Banner initialList={lobby.banners} />
          <Sections />
        </WithHeader>
      </div>
    </GameProvider>
  );
}
