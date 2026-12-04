import type { ReactNode } from "react";
import { ListKeywordsProvider } from "@/features/games/list/list-keywords";

/** 厂商游戏列表共用的 layout：切换厂商时保留搜索词（与 h5 一致） */
export default function GameListLayout({ children }: { children: ReactNode }) {
  return <ListKeywordsProvider>{children}</ListKeywordsProvider>;
}
