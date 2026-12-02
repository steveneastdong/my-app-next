import type { Team } from "@/lib/types";

const SIZES = {
  sm: "size-7 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-16 text-base sm:size-20 sm:text-lg",
} as const;

/** 占位队徽：用队伍主色 + 缩写，接入真实数据后可替换为 next/image */
export function TeamBadge({
  team,
  size = "md",
  className = "",
}: {
  team: Team;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`${SIZES[size]} ${className} inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ring-2 ring-white/70 dark:ring-white/10`}
      style={{ backgroundColor: team.color }}
    >
      {team.short}
    </span>
  );
}
