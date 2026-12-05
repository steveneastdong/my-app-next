"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * 默认行为与 h5 里这些请求（普通 axios 调用）一致：失败不重试，切回窗口、恢复网络时不自动重新请求，
 * 断网时照常发出请求并得到失败结果（库的默认做法是挂起等网络恢复）。
 * staleTime 保持默认的 0：组件每次挂载、离开的页面再次显示时都重新请求。
 */
const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: "always" },
    },
  });

let browserClient: QueryClient | undefined;

/** 服务端每次渲染用新的实例（不同请求之间不共享数据），浏览器里全程共用一个 */
function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}

/** 浏览器端取数（useQuery）的缓存，放在页面外壳最外层 */
export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
