import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";
import type { Pagination } from "@/lib/h5/types";
import { BANNER_PARAMS, buildGames, GAME_MENU_PARAMS } from "./build-games";
import type { BannerItem, GameMenu, Games } from "./types";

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
