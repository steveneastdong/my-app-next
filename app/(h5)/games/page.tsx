import type { Metadata } from "next";
import { Suspense } from "react";
import { Banner } from "@/features/games/banner";
import { GameProvider } from "@/features/games/context";
import { GamesView, MaintenanceToast } from "@/features/games/games-view";
import { Sections } from "@/features/games/sections";
import { getLobbyData } from "@/features/games/server";
import { getShellData } from "@/features/shell/server";
import { WithHeader } from "@/features/shell/with-header";

export const metadata: Metadata = { title: "Sảnh Game - 2Q" };

/**
 * 游戏大厅 /games 与厂商游戏列表 /games?category=..&supplier=..
 * 大厅的菜单、Banner、页头数据都在服务端取数并缓存，预渲染进静态 HTML；
 * 列表页依赖地址栏参数，在浏览器里渲染。
 */
export default async function GamesPage() {
  const [shell, lobby] = await Promise.all([getShellData(), getLobbyData()]);

  const lobbyView = (
    <WithHeader data={shell}>
      <Banner initialList={lobby.banners} />
      <Sections />
    </WithHeader>
  );

  return (
    <GameProvider initialGames={lobby.games}>
      <MaintenanceToast />
      {/* 读取地址栏参数前先显示大厅，这样预渲染的 HTML 里就是完整大厅 */}
      <Suspense fallback={lobbyView}>
        <GamesView lobby={lobbyView} />
      </Suspense>
    </GameProvider>
  );
}
