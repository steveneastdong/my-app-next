import { getStandings } from "@/lib/data";
import type { SportFilter } from "@/lib/types";
import { Card } from "./section";
import { TeamBadge } from "./team-badge";

const FORM_STYLE = {
  W: "bg-emerald-500",
  D: "bg-zinc-400",
  L: "bg-red-500",
} as const;

export async function StandingsTable({ sport }: { sport: Promise<SportFilter> }) {
  const league = (await sport) === "basketball" ? "basketball" : "football";
  const { league: name, rows } = await getStandings(league);
  const isFootball = league === "football";

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-zinc-100 px-4 py-3 text-sm font-medium dark:border-zinc-800">
        {name}
      </div>
      <table className="w-full text-sm">
        <thead className="text-xs text-zinc-500">
          <tr>
            <th className="py-2 pl-4 text-left font-normal">#</th>
            <th className="py-2 text-left font-normal">球队</th>
            <th className="py-2 text-center font-normal">{isFootball ? "胜/平/负" : "胜/负"}</th>
            <th className="py-2 pr-4 text-right font-normal">{isFootball ? "积分" : "胜场"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.team.id} className="border-t border-zinc-100 dark:border-zinc-800">
              <td className="py-2.5 pl-4">
                <span
                  className={`inline-flex size-5 items-center justify-center rounded text-xs font-semibold ${
                    r.rank <= 4
                      ? "bg-lime-400 text-zinc-950"
                      : "text-zinc-500"
                  }`}
                >
                  {r.rank}
                </span>
              </td>
              <td className="py-2.5">
                <div className="flex items-center gap-2">
                  <TeamBadge team={r.team} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.team.name}</div>
                    <div className="mt-0.5 flex gap-0.5" aria-label={`近况 ${r.form.join(" ")}`}>
                      {r.form.map((f, i) => (
                        <span key={i} className={`size-1.5 rounded-full ${FORM_STYLE[f]}`} />
                      ))}
                    </div>
                  </div>
                </div>
              </td>
              <td className="py-2.5 text-center font-mono text-xs text-zinc-500 tabular-nums">
                {isFootball ? `${r.won}/${r.drawn}/${r.lost}` : `${r.won}/${r.lost}`}
              </td>
              <td className="py-2.5 pr-4 text-right font-mono font-semibold tabular-nums">
                {r.points}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
