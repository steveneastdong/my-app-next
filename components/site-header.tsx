import Link from "next/link";

const NAV = [
  { href: "/", label: "首页" },
  { href: "/#live", label: "直播" },
  { href: "/#schedule", label: "赛程" },
  { href: "/#results", label: "赛果" },
  { href: "/#standings", label: "积分榜" },
  { href: "/#news", label: "资讯" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 text-white backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-lime-400 text-zinc-950">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 12h4l3-8 4 16 3-8h4" />
            </svg>
          </span>
          <span className="text-lg tracking-tight">
            赛场<span className="text-lime-400">速递</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm md:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <label className="hidden items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm text-zinc-300 sm:flex">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              placeholder="搜索球队、赛事"
              className="w-40 bg-transparent placeholder:text-zinc-500 focus:outline-none"
            />
          </label>
          <button className="rounded-full bg-lime-400 px-4 py-1.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-lime-300">
            登录
          </button>
        </div>
      </div>
    </header>
  );
}
