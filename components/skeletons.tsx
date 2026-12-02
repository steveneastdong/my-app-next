const bar = "animate-pulse rounded bg-zinc-200 dark:bg-zinc-800";

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className={`${bar} size-7 rounded-full`} />
          <div className={`${bar} h-3 flex-1`} />
          <div className={`${bar} h-3 w-10`} />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return <div className="h-80 animate-pulse rounded-3xl bg-zinc-900" />;
}
