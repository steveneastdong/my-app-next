import type { Pagination } from "@/lib/h5/types";
import type { BannerItem, GameCategory, GameItem, GameMenu, GameSupplier } from "./types";

/**
 * 服务端（server.ts → serverPost）和浏览器（api.ts → post）共用的接口定义与数据整理，
 * 接口路径、默认参数只在这里写一次。
 */

/** 一个接口请求：路径 + 请求体；T 只用来标注返回数据的类型 */
export type ApiRequest<T> = { path: string; body: unknown; __result?: T };

const request = <T>(path: string, body: unknown): ApiRequest<T> => ({ path, body });

/** 列表页每页条数（与 h5 一致） */
export const GAME_PAGE_SIZE = 16;

export type GameListParams = { gameType: string; platform: string; page: number; vnName?: string };

export const gameRequests = {
  /** 游戏第三方菜单 */
  menu: () => request<GameMenu>("/casino/third/casino/getGameMenu", { companyAcct: "2QQ", gameDevice: "2" }),
  /** 大厅 Banner */
  banners: () => request<Pagination<BannerItem>>("/system/getBannerList", { bannerType: 1, deviceType: 1, page: 1, size: 10 }),
  /** 某厂商的游戏列表（一页） */
  list: (params: GameListParams) =>
    request<Pagination<GameItem>>("/casino/getCasinoHallList", { h5Support: 1, status: 1, size: GAME_PAGE_SIZE, ...params }),
  /** 今日热门 */
  hot: (gameType: string) => request<GameItem[]>("/casino/getHotGames", { gameType, flashSupport: "1" }),
};

/** 一页列表数据 */
export type Page<T> = { list: T[]; noMore: boolean };

export const toGamePage = (data: Pagination<GameItem> | null | undefined): Page<GameItem> => ({
  list: data?.list ?? [],
  noMore: !data?.list?.length || data.currPageNum === data.totalPage,
});

/** Banner 只保留用到的字段并按 bannerSort 排序 */
export const toBanners = (data: Pagination<BannerItem> | null | undefined): BannerItem[] =>
  (data?.list ?? [])
    .map(({ id, bannerSort, bannerUrl, link }) => ({ id, bannerSort, bannerUrl, link }))
    .sort((a, b) => a.bannerSort - b.bannerSort);

/** 2Q 自营体育：点击进入体育首页 */
export const isSelfSports = (s: Pick<GameSupplier, "gameCode">) => s.gameCode === "2Q";

/** 是否有二级游戏列表（否则点击直接进入游戏） */
export const hasSubList = (s: Pick<GameSupplier, "gameLevel">) => Number(s.gameLevel) > 1;

/** 厂商游戏列表的地址，与 h5 一致（next.config.ts 在服务端改写到 /games/list/...） */
export const gameListHref = (category: GameCategory, supplierKey: string) =>
  `/games?${new URLSearchParams({ category, supplier: supplierKey })}`;
