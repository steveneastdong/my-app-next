"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useGameContext } from "./context";
import type { GameCategory } from "./types";

/**
 * 游戏列表页由地址栏参数决定：/games?category=1&supplier=1/PG
 * 对应 h5 的 useGameQuery + useGameData。使用它的组件需要包在 <Suspense> 里。
 */
export function useGameQuery() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { games } = useGameContext();

  const category = searchParams.get("category") as GameCategory | null;
  const supplier = searchParams.get("supplier");
  const isListPage = !!category && !!supplier;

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

  return { category, supplier, isListPage, currentCategory, currentSupplier, goBack, goTo };
}
