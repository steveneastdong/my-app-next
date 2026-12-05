import { apiRequest } from "@/lib/api-request";
import type { Pagination } from "@/lib/types";
import type { Page } from "@/lib/use-paged-list";
import type { BannerItem, GameCategory, GameItem, GameMenu, GameSupplier } from "./types";

/**
 * 服务端（server.ts → serverPost）和浏览器（api.ts → post）共用的接口定义与数据整理，
 * 接口路径、默认参数只在这里写一次。
 */

const request = apiRequest;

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
export type { Page };

export const toGamePage = (data: Pagination<GameItem> | null | undefined): Page<GameItem> => ({
  list: data?.list ?? [],
  noMore: !data?.list?.length || data.currPageNum === data.totalPage,
});

/** 列表页顶部“今日热门”只展示前 2 个；接口返回十几个，其余不发给浏览器 */
export const toPinned = (data: GameItem[] | null | undefined): GameItem[] => (data ?? []).slice(0, 2);

/** Banner 只保留用到的字段并按 bannerSort 排序 */
export const toBanners = (data: Pagination<BannerItem> | null | undefined): BannerItem[] =>
  (data?.list ?? [])
    .map(({ id, bannerSort, bannerUrl, link }) => ({ id, bannerSort, bannerUrl, link }))
    .sort((a, b) => a.bannerSort - b.bannerSort);

/** 2Q 自营体育：点击进入体育首页 */
export const isSelfSports = (s: Pick<GameSupplier, "gameCode">) => s.gameCode === "2Q";

/** 是否有二级游戏列表（否则点击直接进入游戏） */
export const hasSubList = (s: Pick<GameSupplier, "gameLevel">) => Number(s.gameLevel) > 1;

/** 维护中：入口置灰，不能点击 */
export const isMaintenance = (s: Pick<GameSupplier, "status">) => s.status === 0;

/** 点击大厅里的厂商入口后做什么：维护中不能点；有站内页面的跳转（link）；其余直接进入游戏（enter） */
export type SupplierAction = { type: "maintenance" } | { type: "link"; href: string } | { type: "enter" };

/** 厂商游戏列表的地址，与 h5 一致（next.config.ts 在服务端改写到 /games/list/...） */
export const gameListHref = (category: GameCategory, supplierKey: string) =>
  `/games?${new URLSearchParams({ category, supplier: supplierKey })}`;

/** 厂商入口的点击行为：自营体育去体育首页，有二级列表的去厂商列表，其余直接进入游戏 */
export function supplierAction(category: GameCategory, s: GameSupplier): SupplierAction {
  if (isMaintenance(s)) return { type: "maintenance" };
  if (isSelfSports(s)) return { type: "link", href: "/sports" };
  if (hasSubList(s)) return { type: "link", href: gameListHref(category, s.key) };
  return { type: "enter" };
}

/**
 * 进入游戏请求失败时弹窗显示的文案。请求层对账号冻结等状态码抛出的是整个响应（带 msg），
 * 字符串是系统繁忙一类的提示，其余（断网等）没有可显示的文案
 */
export function entryErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  const msg = (error as { msg?: unknown } | null)?.msg;
  return typeof msg === "string" && msg ? msg : "error unknown";
}
