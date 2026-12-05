import type { Metadata } from "next";
import { GameProvider } from "@/features/games/core/games-provider";
import { GamesPage } from "@/features/games/games-page";
import { getLobbyData } from "@/features/games/core/server";
import { Banner } from "@/features/games/lobby/banner";
import { MaintenanceToast } from "@/features/games/lobby/maintenance-toast";
import { Sections } from "@/features/games/lobby/sections";
import { getShellData } from "@/features/shell/core/server";
import { WithHeader } from "@/features/shell/with-header";

export const metadata: Metadata = { title: "Sảnh Game - 2Q" };

/**
 * 游戏大厅 /games：菜单、Banner、页头数据都在服务端取数并缓存，整页预渲染为静态 HTML。
 * 厂商游戏列表 /games?category=..&supplier=.. 由 next.config.ts 改写到 /games/list/...，不经过这里。
 */
export default async function GamesLobbyPage() {
  const [shell, lobby] = await Promise.all([getShellData(), getLobbyData()]);

  return (
    <GameProvider initialGames={lobby.games}>
      <MaintenanceToast />
      <GamesPage>
        <WithHeader data={shell}>
          <Banner initialList={lobby.banners} />
          <Sections />
        </WithHeader>
      </GamesPage>
    </GameProvider>
  );
}
