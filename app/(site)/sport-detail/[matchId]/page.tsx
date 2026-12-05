import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailLoading, DetailView } from "@/features/sport-detail/detail-view";
import { getFbApiUrl, getMatchDetailInitial } from "@/features/sport-detail/core/server";
import { getShellData } from "@/features/shell/core/server";
import { getSportsLanguage } from "@/features/sports/core/server";

export const metadata: Metadata = { title: "Thể Thao - 2Q" };

/** 依赖 URL 的部分：比赛 id、来源分类、默认菜单，以及赛事详情首屏数据（只缓存几秒），请求时渲染 */
async function DetailContent({ params, searchParams }: PageProps<"/sport-detail/[matchId]">) {
  const [{ matchId }, query] = await Promise.all([params, searchParams]);
  const id = Number(matchId);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  const [initial, language, apiUrl, shell] = await Promise.all([getMatchDetailInitial(id), getSportsLanguage(), getFbApiUrl(), getShellData()]);

  return (
    <DetailView
      key={id}
      matchId={id}
      initial={initial}
      language={language}
      apiUrl={apiUrl}
      type={Number(one(query.type)) || 0}
      initialMenu={one(query.currentMenu) === "chat" ? "chat" : "bet"}
      liveGuideVideo={shell.liveGuideVideo}
    />
  );
}

/** 赛事详情 /sport-detail/[matchId]，对应 h5 pages/Sports/SportDetail */
export default function SportDetailPage(props: PageProps<"/sport-detail/[matchId]">) {
  return (
    <Suspense fallback={<DetailLoading />}>
      <DetailContent {...props} />
    </Suspense>
  );
}
