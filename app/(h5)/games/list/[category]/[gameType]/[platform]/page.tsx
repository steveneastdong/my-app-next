import type { Metadata } from "next";
import { GameProvider } from "@/features/games/context";
import { GameList } from "@/features/games/game-list";
import { getLobbyData, getSupplierGames } from "@/features/games/server";
import type { GameCategory } from "@/features/games/types";
import { ListQueryProvider } from "@/features/games/use-game-query";
import styles from "@/features/games/games-view.module.scss";

export const metadata: Metadata = { title: "Sảnh Game - 2Q" };

/**
 * 构建时按游戏菜单预渲染所有“有二级列表”的厂商页面；菜单里新增的厂商在第一次访问时渲染并缓存。
 * Cache Components 要求至少返回一组参数，菜单取数失败时用一个示例参数兜底。
 */
export async function generateStaticParams() {
  const { games } = await getLobbyData();
  const params = Object.entries(games ?? {}).flatMap(([category, data]) =>
    (data?.items ?? [])
      .filter((el) => el.gameCode !== "2Q" && Number(el.gameLevel) > 1)
      .map((el) => ({ category, gameType: el.gameType, platform: el.platform })),
  );
  return params.length ? params : [{ category: "1", gameType: "1", platform: "PG" }];
}

/**
 * 厂商游戏列表。浏览器地址是 h5 的 /games?category=1&supplier=1/PG，由 next.config.ts 改写到这里，
 * 菜单、第一页游戏、今日热门都在服务端取数，整页服务端渲染。
 */
export default async function GameListPage({ params }: PageProps<"/games/list/[category]/[gameType]/[platform]">) {
  const { category, gameType, platform } = await params;
  const [lobby, data] = await Promise.all([getLobbyData(), getSupplierGames(gameType, platform)]);

  return (
    <GameProvider initialGames={lobby.games}>
      <ListQueryProvider category={category as GameCategory} supplier={`${gameType}/${platform}`}>
        <div className={styles.gamesPage}>
          <GameList initial={data.first} initialHot={data.hot} />
        </div>
      </ListQueryProvider>
    </GameProvider>
  );
}
