import type { Metadata } from "next";
import { GameProvider } from "@/features/games/context";
import { GameStage } from "@/features/games/game-stage";

export const metadata: Metadata = { title: "2Q" };

/** 全屏游戏容器：进入游戏后跳到这里，用 iframe 打开厂商地址 */
export default function GameStagePage() {
  return (
    <GameProvider initialGames={{}}>
      <GameStage />
    </GameProvider>
  );
}
