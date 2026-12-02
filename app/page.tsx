import { Suspense } from "react";
import { FeaturedMatch } from "@/components/featured-match";
import { LiveDot } from "@/components/live-dot";
import { LiveMatches } from "@/components/live-matches";
import { Results, Schedule } from "@/components/match-list";
import { NewsList } from "@/components/news-list";
import { Section } from "@/components/section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CardsSkeleton, HeroSkeleton, ListSkeleton } from "@/components/skeletons";
import { SportTabs } from "@/components/sport-tabs";
import { StandingsTable } from "@/components/standings-table";
import { parseSport } from "@/lib/data";
import type { SportFilter } from "@/lib/types";

export default function Home({ searchParams }: PageProps<"/">) {
  // searchParams 是请求时数据：不在这里 await，而是把 Promise 交给各个 Suspense 区块，
  // 这样页面外壳（导航、标题、骨架屏）可以预渲染。
  const sport: Promise<SportFilter> = searchParams.then((p) => parseSport(p.sport));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Suspense fallback={<SportTabs />}>
          <ActiveSportTabs sport={sport} />
        </Suspense>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-10">
            <Suspense fallback={<HeroSkeleton />}>
              <FeaturedMatch />
            </Suspense>

            <Section
              id="live"
              title={
                <>
                  <LiveDot /> 正在直播
                </>
              }
              action={<span className="text-xs text-zinc-500">每 30 秒自动刷新</span>}
            >
              <Suspense fallback={<CardsSkeleton count={4} />}>
                <LiveMatches sport={sport} />
              </Suspense>
            </Section>

            <Section id="schedule" title="赛程预告" action={<MoreLink />}>
              <Suspense fallback={<ListSkeleton rows={5} />}>
                <Schedule sport={sport} />
              </Suspense>
            </Section>

            <Section id="results" title="最新赛果" action={<MoreLink />}>
              <Suspense fallback={<ListSkeleton rows={4} />}>
                <Results sport={sport} />
              </Suspense>
            </Section>
          </div>

          <aside className="space-y-10">
            <Section id="standings" title="积分榜" action={<MoreLink label="完整榜单" />}>
              <Suspense fallback={<ListSkeleton rows={8} />}>
                <StandingsTable sport={sport} />
              </Suspense>
            </Section>

            <Section id="news" title="热门资讯" action={<MoreLink />}>
              <Suspense fallback={<ListSkeleton rows={5} />}>
                <NewsList sport={sport} />
              </Suspense>
            </Section>

            <div className="rounded-2xl bg-gradient-to-br from-lime-300 to-emerald-400 p-5 text-zinc-950">
              <p className="text-base font-bold">比分提醒，第一时间知道</p>
              <p className="mt-1 text-sm text-zinc-800">
                关注你喜欢的球队，进球、开赛、完赛实时推送。
              </p>
              <button className="mt-4 rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-800">
                下载 App
              </button>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function ActiveSportTabs({ sport }: { sport: Promise<SportFilter> }) {
  return <SportTabs active={await sport} />;
}

function MoreLink({ label = "查看全部" }: { label?: string }) {
  return (
    <a href="#" className="text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
      {label} →
    </a>
  );
}
