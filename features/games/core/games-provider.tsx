"use client";

import { useQuery } from "@tanstack/react-query";
import { createContext, use, type ReactNode } from "react";
import { FullPageLoading } from "@/ui/loading";
import { getGameMenu } from "./api";
import { buildGames } from "./build-games";
import type { Games } from "./types";
import { useGameEntryLoading } from "./entry-loading";

const GamesContext = createContext<Games | null>(null);

/** 大厅分类和厂商（游戏菜单） */
export function useGames() {
  const games = use(GamesContext);
  if (!games) throw new Error("useGames 必须在 GameProvider 内使用");
  return games;
}

/** 菜单取数失败时按空菜单显示，与 h5 一致 */
const EMPTY_GAMES = buildGames({});

/** 进入游戏时的全屏加载 */
function EntryLoading() {
  return useGameEntryLoading() ? <FullPageLoading dark /> : null;
}

/**
 * 提供游戏菜单。initialGames 来自服务端；服务端取数失败（为 null）时，在浏览器里再请求一次并显示加载动画。
 */
export function GameProvider({ initialGames, children }: { initialGames: Games | null; children: ReactNode }) {
  const { data, isError } = useQuery({
    queryKey: ["games", "menu"],
    queryFn: () => getGameMenu().then((res) => buildGames(res.data ?? {})),
    enabled: initialGames === null,
    staleTime: Infinity,
  });
  const games = initialGames ?? data ?? (isError ? EMPTY_GAMES : null);
  if (!games) return <FullPageLoading />;

  return (
    <GamesContext value={games}>
      <EntryLoading />
      {children}
    </GamesContext>
  );
}
