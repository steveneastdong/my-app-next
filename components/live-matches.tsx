import { getLiveMatches } from "@/lib/data";
import type { SportFilter } from "@/lib/types";
import { LiveDot } from "./live-dot";
import { LiveRefresher } from "./live-refresher";
import { EmptyState } from "./section";
import { TeamBadge } from "./team-badge";

export async function LiveMatches({ sport }: { sport: Promise<SportFilter> }) {
  const matches = await getLiveMatches(await sport);

  if (matches.length === 0) return <EmptyState text="当前没有进行中的比赛" />;

  return (
    <>
      <LiveRefresher />
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
        {matches.map((m) => {
          const homeLeads = (m.homeScore ?? 0) > (m.awayScore ?? 0);
          const awayLeads = (m.awayScore ?? 0) > (m.homeScore ?? 0);
          return (
            <article
              key={m.id}
              className="w-72 shrink-0 snap-start rounded-2xl border border-zinc-200 bg-white p-4 transition-shadow hover:shadow-md sm:w-auto dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="truncate text-zinc-500">{m.league}</span>
                <span className="flex shrink-0 items-center gap-1.5 font-semibold text-red-500">
                  <LiveDot />
                  {m.clock}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  { team: m.home, score: m.homeScore, lead: homeLeads },
                  { team: m.away, score: m.awayScore, lead: awayLeads },
                ].map(({ team, score, lead }) => (
                  <div key={team.id} className="flex items-center gap-3">
                    <TeamBadge team={team} size="sm" />
                    <span className={`flex-1 truncate text-sm ${lead ? "font-semibold" : ""}`}>
                      {team.name}
                    </span>
                    <span className={`font-mono text-lg tabular-nums ${lead ? "font-bold" : "text-zinc-500"}`}>
                      {score}
                    </span>
                  </div>
                ))}
              </div>
              {m.hasStream && (
                <button className="mt-3 w-full rounded-lg bg-zinc-100 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700">
                  ▶ 观看直播
                </button>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
