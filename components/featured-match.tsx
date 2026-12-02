import { Suspense } from "react";
import { getFeaturedMatch, getLiveScore } from "@/lib/data";
import { SPORT_LABELS } from "@/lib/mock-data";
import { LiveDot } from "./live-dot";
import { TeamBadge } from "./team-badge";

/** 焦点赛事：赛事信息走缓存进入静态外壳，比分在请求时流式补充 */
export async function FeaturedMatch() {
  const match = await getFeaturedMatch();
  return (
    <article className="relative overflow-hidden rounded-3xl bg-zinc-950 text-white">
      <div
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(600px circle at 0% 0%, ${match.home.color}55, transparent 60%), radial-gradient(600px circle at 100% 100%, ${match.away.color}55, transparent 60%)`,
        }}
      />
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/5" />
      <div className="relative p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
          <span className="rounded-full bg-lime-400 px-2.5 py-0.5 font-semibold text-zinc-950">
            焦点战
          </span>
          <span>{SPORT_LABELS[match.sport]}</span>
          <span className="text-zinc-500">·</span>
          <span>{match.league}</span>
          {match.round && (
            <>
              <span className="text-zinc-500">·</span>
              <span>{match.round}</span>
            </>
          )}
        </div>

        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex flex-col items-center gap-3 text-center">
            <TeamBadge team={match.home} size="lg" />
            <span className="text-base font-semibold sm:text-xl">{match.home.name}</span>
            <span className="text-xs text-zinc-400">主场</span>
          </div>
          <Suspense fallback={<ScoreFallback time={match.time} />}>
            <FeaturedScore id={match.id} />
          </Suspense>
          <div className="flex flex-col items-center gap-3 text-center">
            <TeamBadge team={match.away} size="lg" />
            <span className="text-base font-semibold sm:text-xl">{match.away.name}</span>
            <span className="text-xs text-zinc-400">客场</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-sm">
          <span className="text-zinc-400">
            {match.day} {match.time}
            {match.venue && ` · ${match.venue}`}
          </span>
          <div className="flex gap-2">
            <button className="rounded-full border border-white/20 px-4 py-2 font-medium transition-colors hover:bg-white/10">
              数据统计
            </button>
            {match.hasStream && (
              <button className="flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 font-semibold text-zinc-950 transition-colors hover:bg-lime-300">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                  <path d="M8 5v14l11-7z" />
                </svg>
                观看直播
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

async function FeaturedScore({ id }: { id: string }) {
  const score = await getLiveScore(id);
  if (!score) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="font-mono text-4xl font-bold tabular-nums sm:text-6xl">
        {score.homeScore}
        <span className="mx-2 text-zinc-500 sm:mx-3">:</span>
        {score.awayScore}
      </div>
      {score.clock && (
        <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-400">
          <LiveDot /> {score.clock}
        </span>
      )}
    </div>
  );
}

function ScoreFallback({ time }: { time: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="font-mono text-4xl font-bold text-zinc-600 sm:text-6xl">- : -</div>
      <span className="text-xs text-zinc-500">{time}</span>
    </div>
  );
}
