"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { FullPageLoading } from "@/features/shell/loading";
import { getGameMenu } from "./api";
import { buildGames } from "./build-games";
import type { Games } from "./types";

type GameContextValue = {
  games: Games;
  /** 正在请求进入游戏的地址（显示全屏加载） */
  gameEntryLoading: boolean;
  setGameEntryLoading: (loading: boolean) => void;
};

const GameContext = createContext<GameContextValue | null>(null);

export function useGameContext() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGameContext 必须在 GameProvider 内使用");
  return ctx;
}

/**
 * 游戏大厅的共享状态。
 * initialGames 来自服务端；服务端取数失败（为 null）时，在浏览器里再请求一次并显示加载动画。
 */
export function GameProvider({ initialGames, children }: { initialGames: Games | null; children: ReactNode }) {
  const [fetched, setFetched] = useState<Games | null>(null);
  const [gameEntryLoading, setGameEntryLoading] = useState(false);
  const games = initialGames ?? fetched;

  useEffect(() => {
    if (initialGames) return;
    let cancelled = false;
    getGameMenu()
      .then((res) => !cancelled && setFetched(buildGames(res.data ?? {})))
      .catch(() => !cancelled && setFetched(buildGames({})));
    return () => {
      cancelled = true;
    };
  }, [initialGames]);

  const value = useMemo(
    () => (games ? { games, gameEntryLoading, setGameEntryLoading } : null),
    [games, gameEntryLoading],
  );

  if (!value) return <FullPageLoading />;

  return (
    <GameContext.Provider value={value}>
      {gameEntryLoading && <FullPageLoading dark />}
      {children}
    </GameContext.Provider>
  );
}
