import Link from "next/link";
import type { SportFilter } from "@/lib/types";

const TABS: { key: SportFilter; label: string; icon: string }[] = [
  { key: "all", label: "全部", icon: "🏟️" },
  { key: "football", label: "足球", icon: "⚽" },
  { key: "basketball", label: "篮球", icon: "🏀" },
  { key: "tennis", label: "网球", icon: "🎾" },
  { key: "esports", label: "电竞", icon: "🎮" },
];

export function SportTabs({ active }: { active?: SportFilter }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.key === "all" ? "/" : `/?sport=${tab.key}`}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "border-zinc-950 bg-zinc-950 text-white dark:border-lime-400 dark:bg-lime-400 dark:text-zinc-950"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600"
            }`}
          >
            <span aria-hidden>{tab.icon}</span>
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
