import { getNews } from "@/lib/data";
import { SPORT_LABELS } from "@/lib/mock-data";
import type { SportFilter } from "@/lib/types";
import { Card, EmptyState } from "./section";

export async function NewsList({ sport }: { sport: Promise<SportFilter> }) {
  const news = await getNews(await sport);
  if (news.length === 0) return <EmptyState text="暂无相关资讯" />;
  return (
    <Card className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {news.map((n) => (
        <a key={n.id} href="#" className="block px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="rounded bg-lime-100 px-1.5 py-0.5 font-medium text-lime-800 dark:bg-lime-400/15 dark:text-lime-300">
              {n.tag}
            </span>
            <span>{SPORT_LABELS[n.sport]}</span>
            <span className="ml-auto">{n.publishedLabel}</span>
          </div>
          <h3 className="mt-1.5 line-clamp-2 text-sm font-medium leading-6">{n.title}</h3>
          <p className="mt-1 line-clamp-1 text-xs text-zinc-500">{n.summary}</p>
        </a>
      ))}
    </Card>
  );
}
