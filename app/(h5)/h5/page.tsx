import type { Metadata } from "next";
import { GameStage } from "@/features/games/play/game-stage";

export const metadata: Metadata = { title: "2Q" };

/** 全屏游戏容器：进入游戏后跳到这里，用 iframe 打开厂商地址 */
export default function GameStagePage() {
  return <GameStage />;
}
