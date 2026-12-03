"use client";

import { post } from "@/lib/h5/request";
import { gameRequests, toBanners, toGamePage, type ApiRequest, type GameListParams } from "./shared";
import type { GameEntryRes } from "./types";

/** 浏览器端发起共用定义里的请求 */
const send = <T>({ path, body }: ApiRequest<T>, signal?: AbortSignal) => post<T>(path, body, { signal });

/** 游戏第三方菜单 */
export const getGameMenu = () => send(gameRequests.menu());

/** 大厅 Banner（已排序） */
export const getBanners = (signal?: AbortSignal) => send(gameRequests.banners(), signal).then((res) => toBanners(res.data));

/** 某厂商的一页游戏 */
export const getGamePage = (params: GameListParams, signal?: AbortSignal) =>
  send(gameRequests.list(params), signal).then((res) => toGamePage(res.data));

/** 今日热门 */
export const getHotGames = (gameType: string, signal?: AbortSignal) =>
  send(gameRequests.hot(gameType), signal).then((res) => res.data ?? []);

/** 获取进入游戏的地址 */
export const getGameEntry = (params: {
  device: string;
  platform?: string;
  gameCode?: string;
  gameType?: string;
  gameCategory?: unknown;
  homeUrl: string;
}) => post<GameEntryRes>("/casino/forwardGame", params);
