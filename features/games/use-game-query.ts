"use client";

import { useRouter } from "next/navigation";
import { createContext, createElement, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useGameContext } from "./context";
import type { GameCategory } from "./types";

type ListQuery = { category: GameCategory; supplier: string };

const ListQueryContext = createContext<ListQuery | null>(null);

/**
 * 当前列表页的分类与厂商。由服务端页面从路由参数传入，
 * 不读 useSearchParams，所以列表页可以整页在服务端渲染。
 */
export function ListQueryProvider({ children, ...query }: ListQuery & { children: ReactNode }) {
  return createElement(ListQueryContext.Provider, { value: query }, children);
}

/**
 * 游戏列表页的地址与 h5 一致：/games?category=1&supplier=1/PG
 * （next.config.ts 把它在服务端改写到 /games/list/1/1/PG）。对应 h5 的 useGameQuery + useGameData。
 */
export function useGameQuery() {
  const router = useRouter();
  const query = useContext(ListQueryContext);
  const { games } = useGameContext();

  const category = query?.category ?? null;
  const supplier = query?.supplier ?? null;

  const currentCategory = category ? games[category] : undefined;
  const currentSupplier = currentCategory?.items.find((el) => el.key === supplier);

  const goBack = useCallback(() => router.push("/games"), [router]);

  const goTo = useCallback(
    (next: { category?: GameCategory; supplier?: string }) => {
      const params = new URLSearchParams({
        category: next.category ?? category ?? "",
        supplier: next.supplier ?? supplier ?? "",
      });
      router.push(`/games?${params}`);
    },
    [router, category, supplier],
  );

  return { category, supplier, currentCategory, currentSupplier, goBack, goTo };
}

type Keywords = { keywords: string; setKeywords: (v: string) => void };

const KeywordsContext = createContext<Keywords | null>(null);

/**
 * 列表页搜索词。放在列表的 layout 里，切换厂商（换路由参数）时不会被清空，与 h5 一致。
 */
export function ListKeywordsProvider({ children }: { children: ReactNode }) {
  const [keywords, setKeywords] = useState("");
  const value = useMemo(() => ({ keywords, setKeywords }), [keywords]);
  return createElement(KeywordsContext.Provider, { value }, children);
}

export function useListKeywords(): Keywords {
  const ctx = useContext(KeywordsContext);
  if (!ctx) throw new Error("useListKeywords 必须在 ListKeywordsProvider 内使用");
  return ctx;
}
