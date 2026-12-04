"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { getToken, useSession } from "@/lib/h5/session";

/**
 * 需要登录的页面，对应 h5 routes 里的 protectedLoader：登录信息在 localStorage，
 * 所以在浏览器里判断，未登录跳到登录页（带上来源路径）
 */
export function RequireLogin({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isLogin } = useSession();

  useEffect(() => {
    // 水合时 useSession 先给出服务端的空值，这里直接读 localStorage 判断
    if (!getToken()) router.replace(`/login?from=${encodeURIComponent(location.pathname)}`);
  }, [isLogin, router]);

  return isLogin ? children : null;
}
