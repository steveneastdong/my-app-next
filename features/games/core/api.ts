"use client";

import { post, send } from "@/lib/request";
import { gameRequests, toBanners, toGamePage, toPinned, type GameListParams } from "./shared";
import type { GameEntryRes } from "./types";

/** 游戏第三方菜单 */
export const getGameMenu = () => send(gameRequests.menu());

/** 大厅 Banner（已排序） */
export const getBanners = (signal?: AbortSignal) => send(gameRequests.banners(), signal).then((res) => toBanners(res.data));

/** 某厂商的一页游戏 */
export const getGamePage = (params: GameListParams, signal?: AbortSignal) =>
  send(gameRequests.list(params), signal).then((res) => toGamePage(res.data));

/** 今日热门（只取展示的前 2 个） */
export const getHotGames = (gameType: string, signal?: AbortSignal) =>
  send(gameRequests.hot(gameType), signal).then((res) => toPinned(res.data));

/** 获取进入游戏的地址 */
export const getGameEntry = (params: {
  device: string;
  platform?: string;
  gameCode?: string;
  gameType?: string;
  gameCategory?: unknown;
  homeUrl: string;
}) => post<GameEntryRes>("/casino/forwardGame", params);
