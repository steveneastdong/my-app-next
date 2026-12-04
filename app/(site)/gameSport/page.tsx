import type { Metadata } from "next";
import { Suspense } from "react";
import { GameSportView } from "@/features/notes/game/game-sport";
import { RequireLogin } from "@/features/notes/shared/require-login";
import { getSportsLanguage } from "@/features/sports/core/server";

export const metadata: Metadata = { title: "Vé Cược - 2Q" };

/** 体育注单要显示运动名，取自语言文件（缓存几小时） */
async function GameSportContent() {
  const language = await getSportsLanguage();
  return (
    <RequireLogin>
      <GameSportView sports={language?.sports ?? {}} />
    </RequireLogin>
  );
}

/** 游戏注单明细 /gameSport，对应 h5 notes/component/gameHistory/gameSport（需要登录）。从 /notes/game 点进来，数据经 sessionStorage 传入 */
export default function GameSportPage() {
  return (
    <Suspense fallback={null}>
      <GameSportContent />
    </Suspense>
  );
}
