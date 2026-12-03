"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { useGames } from "../core/context";
import { gameListHref } from "../core/shared";
import type { GameCategory } from "../core/types";

type ListQuery = { category: GameCategory; gameType: string; platform: string };

const ListQueryContext = createContext<ListQuery | null>(null);

/**
 * 当前列表页的分类与厂商。由服务端页面从路由参数传入，
 * 不读 useSearchParams，所以列表页可以整页在服务端渲染。
 */
export function ListQueryProvider({ children, ...query }: ListQuery & { children: ReactNode }) {
  return <ListQueryContext.Provider value={query}>{children}</ListQueryContext.Provider>;
}

/**
 * 当前列表页的分类、厂商和跳转方法，对应 h5 的 useGameQuery + useGameData。
 * 地址与 h5 一致：/games?category=1&supplier=1/PG（next.config.ts 在服务端改写到 /games/list/1/1/PG）
 */
export function useGameQuery() {
  const query = useContext(ListQueryContext);
  if (!query) throw new Error("useGameQuery 必须在 ListQueryProvider 内使用");
  const router = useRouter();
  const games = useGames();

  const supplierKey = `${query.gameType}/${query.platform}`;
  const currentCategory = games[query.category];
  const currentSupplier = currentCategory?.items.find((el) => el.key === supplierKey);

  return {
    ...query,
    currentCategory,
    currentSupplier,
    goBack: () => router.push("/games"),
    /** 切换到同一分类下的另一个厂商 */
    switchSupplier: (key: string) => router.push(gameListHref(query.category, key)),
  };
}
