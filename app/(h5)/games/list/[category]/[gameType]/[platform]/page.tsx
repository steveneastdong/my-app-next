import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GameProvider } from "@/features/games/core/games-provider";
import { GamesPage } from "@/features/games/core/games-page";
import { getLobbyData, getSupplierGames, type SupplierGames } from "@/features/games/core/server";
import { hasSubList, isSelfSports } from "@/features/games/core/shared";
import type { GameCategory, Games } from "@/features/games/core/types";
import { GameList } from "@/features/games/list/game-list";
import { ListQueryProvider } from "@/features/games/list/list-query";
import { FullPageLoading } from "@/features/shell/loading";

export const metadata: Metadata = { title: "Sảnh Game - 2Q" };

/**
 * 构建时按游戏菜单预渲染所有“有二级列表”的厂商页面；菜单里新增的厂商在第一次访问时渲染并缓存。
 * Cache Components 要求至少返回一组参数，菜单取数失败时用一个示例参数兜底。
 */
export async function generateStaticParams() {
  const { games } = await getLobbyData();
  const params = Object.entries(games ?? {}).flatMap(([category, data]) =>
    (data?.items ?? [])
      .filter((el) => !isSelfSports(el) && hasSubList(el))
      .map((el) => ({ category, gameType: el.gameType, platform: el.platform })),
  );
  return params.length ? params : [{ category: "1", gameType: "1", platform: "PG" }];
}

type Params = PageProps<"/games/list/[category]/[gameType]/[platform]">["params"];

/**
 * 厂商游戏列表。浏览器地址是 h5 的 /games?category=1&supplier=1/PG，由 next.config.ts 改写到这里。
 *
 * 与地址无关的部分（游戏菜单、页面容器）放在 Suspense 外，属于所有厂商共用的页面外壳，站内跳转时立即显示；
 * 读取路由参数和取列表数据放在 Suspense 里。构建时预渲染的厂商页面会直接带上完整列表，
 * 站内跳转则先显示加载动画，再流式填入列表。
 *
 * 游戏菜单和厂商列表数据同时开始请求：后者只是先发出去，等到 Suspense 里面才读取结果，不会拖慢页面外壳。
 */
export default async function GameListPage({ params }: PageProps<"/games/list/[category]/[gameType]/[platform]">) {
  const supplierData = params.then(({ gameType, platform }) => getSupplierGames(gameType, platform));
  const lobby = await getLobbyData();

  return (
    <GameProvider initialGames={lobby.games}>
      <GamesPage>
        <Suspense fallback={<FullPageLoading />}>
          <SupplierGameList params={params} games={lobby.games} data={supplierData} />
        </Suspense>
      </GamesPage>
    </GameProvider>
  );
}

/** 地址里的分类、厂商是否在菜单里，且该厂商有二级列表 */
function isListedSupplier(games: Games, category: string, supplierKey: string): category is GameCategory {
  const supplier = games[category as GameCategory]?.items.find((el) => el.key === supplierKey);
  return !!supplier && !isSelfSports(supplier) && hasSubList(supplier);
}

/**
 * 读取路由参数，等第一页游戏和今日热门（均有缓存，页面一开始就已发出请求）到达后渲染列表。
 * 地址是用户可以随便改的：分类或厂商不在菜单里时回到大厅（菜单没取到时无法判断，照常渲染）
 */
async function SupplierGameList({ params, games, data: dataPromise }: { params: Params; games: Games | null; data: Promise<SupplierGames> }) {
  const { category, gameType, platform } = await params;
  if (games && !isListedSupplier(games, category, `${gameType}/${platform}`)) redirect("/games");
  const data = await dataPromise;

  return (
    <ListQueryProvider category={category as GameCategory} gameType={gameType} platform={platform}>
      <GameList initial={data.first} initialHot={data.hot} />
    </ListQueryProvider>
  );
}
