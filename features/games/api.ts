"use client";

import { post } from "@/lib/h5/request";
import type { Pagination } from "@/lib/h5/types";
import { BANNER_PARAMS, GAME_MENU_PARAMS } from "./build-games";
import type { BannerItem, GameEntryRes, GameItem, GameMenu } from "./types";

/** 获取游戏第三方菜单列表 */
export const getGameMenu = () => post<GameMenu>("/casino/third/casino/getGameMenu", GAME_MENU_PARAMS);

/** 获取 Banner */
export const getBannerList = () => post<Pagination<BannerItem>>("/system/getBannerList", BANNER_PARAMS);

/** 获取某厂商的游戏列表 */
export const getGameList = (
  params: { gameType: string; platform: string; page: number; size: number; vnName?: string },
  signal?: AbortSignal,
) => post<Pagination<GameItem>>("/casino/getCasinoHallList", { h5Support: 1, status: 1, ...params }, { signal });

/** 获取热门游戏 */
export const getHotGames = (gameType: string, signal?: AbortSignal) =>
  post<GameItem[]>("/casino/getHotGames", { gameType, flashSupport: "1" }, { signal });

/** 获取进入游戏的地址 */
export const getGameEntry = (params: {
  device: string;
  platform?: string;
  gameCode?: string;
  gameType?: string;
  gameCategory?: unknown;
  homeUrl: string;
}) => post<GameEntryRes>("/casino/forwardGame", params);
