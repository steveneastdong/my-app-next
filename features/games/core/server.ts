import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";
import { buildGames } from "./build-games";
import { gameRequests, toBanners, toGamePage, type ApiRequest, type Page } from "./shared";
import type { BannerItem, GameItem, Games } from "./types";

/** 服务端发起共用定义里的请求，失败返回 null */
const send = <T>({ path, body }: ApiRequest<T>) => serverPost<T>(path, body);

/**
 * 游戏大厅首屏数据：菜单和 Banner 都是公开接口，服务端取数后缓存，进入预渲染的页面外壳。
 * 取数失败时返回 null，浏览器会自己再请求一次。
 */
export async function getLobbyData(): Promise<{ games: Games | null; banners: BannerItem[] | null }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-games");

  const [menu, banners] = await Promise.all([send(gameRequests.menu()), send(gameRequests.banners())]);
  return { games: menu && buildGames(menu), banners: banners && toBanners(banners) };
}

export type SupplierGames = {
  /** 第一页游戏（不带搜索词）；取数失败为 null，浏览器会自己再请求 */
  first: Page<GameItem> | null;
  /** 今日热门；取数失败为 null */
  hot: GameItem[] | null;
};

/** 厂商游戏列表首屏数据：第一页游戏 + 今日热门，都是公开接口，服务端取数后缓存 */
export async function getSupplierGames(gameType: string, platform: string): Promise<SupplierGames> {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-games", `h5-games-${gameType}-${platform}`);

  const [page, hot] = await Promise.all([
    send(gameRequests.list({ gameType, platform, page: 1 })),
    send(gameRequests.hot(gameType)),
  ]);
  return { first: page && toGamePage(page), hot };
}
