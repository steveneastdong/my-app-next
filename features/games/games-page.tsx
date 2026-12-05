import type { ReactNode } from "react";

export function GamesPage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-(--app-height) flex-col">{children}</div>;
}
