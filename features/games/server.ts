import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";
import type { Pagination } from "@/lib/h5/types";
import { BANNER_PARAMS, buildGames, GAME_MENU_PARAMS } from "./build-games";
import type { BannerItem, GameItem, GameMenu, Games } from "./types";

/**
 * 游戏大厅首屏数据：菜单和 Banner 都是公开接口，服务端取数后缓存，进入预渲染的页面外壳。
 * 取数失败时返回 null，浏览器会自己再请求一次。
 */
export async function getLobbyData(): Promise<{ games: Games | null; banners: BannerItem[] | null }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-games");

  const [menu, banners] = await Promise.all([
    serverPost<GameMenu>("/casino/third/casino/getGameMenu", GAME_MENU_PARAMS),
    serverPost<Pagination<BannerItem>>("/system/getBannerList", BANNER_PARAMS),
  ]);

  return {
    games: menu ? buildGames(menu) : null,
    banners: banners
      ? banners.list
          .map(({ id, bannerSort, bannerUrl, link }) => ({ id, bannerSort, bannerUrl, link }))
          .sort((a, b) => a.bannerSort - b.bannerSort)
      : null,
  };
}

/** 列表页每页条数（与 h5 一致） */
export const GAME_LIST_PAGE_SIZE = 16;

export type SupplierGames = {
  /** 第一页游戏（不带搜索词）；取数失败为 null，浏览器会自己再请求 */
  first: { list: GameItem[]; noMore: boolean } | null;
  /** 今日热门；取数失败为 null */
  hot: GameItem[] | null;
};

/** 厂商游戏列表首屏数据：第一页游戏 + 今日热门，都是公开接口，服务端取数后缓存 */
export async function getSupplierGames(gameType: string, platform: string): Promise<SupplierGames> {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-games", `h5-games-${gameType}-${platform}`);

  const [page, hot] = await Promise.all([
    serverPost<Pagination<GameItem>>("/casino/getCasinoHallList", {
      h5Support: 1,
      status: 1,
      gameType,
      platform,
      page: 1,
      size: GAME_LIST_PAGE_SIZE,
    }),
    serverPost<GameItem[]>("/casino/getHotGames", { gameType, flashSupport: "1" }),
  ]);

  return {
    first: page
      ? { list: page.list ?? [], noMore: page.currPageNum === page.totalPage || !page.list?.length }
      : null,
    hot,
  };
}
