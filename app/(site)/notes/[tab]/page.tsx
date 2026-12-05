import type { Metadata } from "next";
import { Suspense } from "react";
import { getBetLanguage } from "@/domain/sports/bet-language";
import { NotesView } from "@/features/notes/notes-view";
import { RequireLogin } from "@/features/notes/shared/require-login";

export const metadata: Metadata = { title: "Vé Cược - 2Q" };

async function NotesContent({ params }: PageProps<"/notes/[tab]">) {
  const [{ tab }, language] = await Promise.all([params, getBetLanguage()]);
  return (
    <RequireLogin>
      <NotesView initialTab={tab === "sport" ? "sport" : "game"} language={language} />
    </RequireLogin>
  );
}

/** 注单 /notes/sport、/notes/game，对应 h5 pages/notes（需要登录）。注单数据都在浏览器里按登录用户取，玩法时段名等语言表在服务端取（缓存） */
export default function NotesPage(props: PageProps<"/notes/[tab]">) {
  return (
    <Suspense fallback={null}>
      <NotesContent {...props} />
    </Suspense>
  );
}
