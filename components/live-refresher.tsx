"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 定时刷新服务端组件，让直播比分保持最新 */
export function LiveRefresher({ intervalMs = 30_000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
