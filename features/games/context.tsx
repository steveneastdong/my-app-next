"use client";

import { createContext, useContext, type ReactNode } from "react";
import { FullPageLoading } from "@/features/shell/loading";
import { useFallbackData } from "@/lib/h5/hooks";
import { getGameMenu } from "./api";
import { buildGames } from "./build-games";
import type { Games } from "./types";
import { useGameEntryLoading } from "./use-game-entry";

const GamesContext = createContext<Games | null>(null);

/** 大厅分类和厂商（游戏菜单） */
export function useGames() {
  const games = useContext(GamesContext);
  if (!games) throw new Error("useGames 必须在 GameProvider 内使用");
  return games;
}

/** 菜单取数失败时按空菜单显示，与 h5 一致 */
const fetchGames = () =>
  getGameMenu()
    .then((res) => buildGames(res.data ?? {}))
    .catch(() => buildGames({}));

/** 进入游戏时的全屏加载 */
function EntryLoading() {
  return useGameEntryLoading() ? <FullPageLoading dark /> : null;
}

/**
 * 提供游戏菜单。initialGames 来自服务端；服务端取数失败（为 null）时，在浏览器里再请求一次并显示加载动画。
 */
export function GameProvider({ initialGames, children }: { initialGames: Games | null; children: ReactNode }) {
  const games = useFallbackData(initialGames, "menu", fetchGames);
  if (!games) return <FullPageLoading />;

  return (
    <GamesContext.Provider value={games}>
      <EntryLoading />
      {children}
    </GamesContext.Provider>
  );
}
