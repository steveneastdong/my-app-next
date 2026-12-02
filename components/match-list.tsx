import { getRecentResults, getUpcomingMatches } from "@/lib/data";
import { SPORT_LABELS } from "@/lib/mock-data";
import type { Match, SportFilter } from "@/lib/types";
import { Card, EmptyState } from "./section";
import { TeamBadge } from "./team-badge";

function groupByDay(matches: Match[]) {
  const groups = new Map<string, Match[]>();
  for (const m of matches) {
    groups.set(m.day, [...(groups.get(m.day) ?? []), m]);
  }
  return [...groups.entries()];
}

export async function Schedule({ sport }: { sport: Promise<SportFilter> }) {
  const matches = await getUpcomingMatches(await sport);
  if (matches.length === 0) return <EmptyState text="暂无赛程安排" />;
  return (
    <div className="space-y-4">
      {groupByDay(matches).map(([day, list]) => (
        <div key={day}>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500">{day}</h3>
          <Card className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {list
              .toSorted((a, b) => a.time.localeCompare(b.time))
              .map((m) => (
                <MatchRow key={m.id} match={m} />
              ))}
          </Card>
        </div>
      ))}
    </div>
  );
}

export async function Results({ sport }: { sport: Promise<SportFilter> }) {
  const matches = await getRecentResults(await sport);
  if (matches.length === 0) return <EmptyState text="暂无赛果" />;
  return (
    <Card className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {matches.map((m) => (
        <MatchRow key={m.id} match={m} />
      ))}
    </Card>
  );
}

function MatchRow({ match: m }: { match: Match }) {
  const finished = m.status === "finished";
  const homeWin = finished && (m.homeScore ?? 0) > (m.awayScore ?? 0);
  const awayWin = finished && (m.awayScore ?? 0) > (m.homeScore ?? 0);

  return (
    <div className="grid grid-cols-[2.75rem_1fr_auto_1fr] items-center gap-2 px-3 sm:grid-cols-[3.5rem_1fr_auto_1fr_auto] sm:gap-3 sm:px-4 py-3 text-sm transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
      <div className="flex flex-col text-xs text-zinc-500">
        <span className="font-mono text-sm text-zinc-900 dark:text-zinc-100">{m.time}</span>
        <span className="truncate">{SPORT_LABELS[m.sport]}</span>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2 text-right">
        <span className={`truncate ${homeWin ? "font-semibold" : ""}`}>{m.home.name}</span>
        <TeamBadge team={m.home} size="sm" className="max-sm:hidden" />
      </div>
      <div className="min-w-14 text-center font-mono whitespace-nowrap tabular-nums">
        {finished ? (
          <span className="rounded-md bg-zinc-100 px-2 py-1 font-semibold dark:bg-zinc-800">
            {m.homeScore} - {m.awayScore}
          </span>
        ) : (
          <span className="text-xs text-zinc-400">VS</span>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <TeamBadge team={m.away} size="sm" className="max-sm:hidden" />
        <span className={`truncate ${awayWin ? "font-semibold" : ""}`}>{m.away.name}</span>
      </div>
      <div className="hidden w-24 truncate text-right text-xs text-zinc-500 sm:block">
        {finished ? m.round : m.hasStream ? <span className="text-lime-600 dark:text-lime-400">● 有直播</span> : m.league}
      </div>
    </div>
  );
}
