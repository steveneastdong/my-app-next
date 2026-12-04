import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import "@/styles/h5/base.scss";
import { BetHost } from "@/features/betting/bet-host";
import { getBetLanguage } from "@/features/betting/server";
import { AnnouncementHost } from "@/features/login/announcement";
import { FullPageLoading } from "@/features/shell/loading";
import { ModalHost } from "@/features/shell/modal";
import { getShellData } from "@/features/shell/server";
import { ServiceHelpHost } from "@/features/shell/service-help";
import { SessionExpiredHost } from "@/features/shell/session-expired";
import { Tabs } from "@/features/shell/tabs";

/** 底部导航：Live 入口地址来自公共配置 */
async function ShellTabs() {
  const shell = await getShellData();
  return <Tabs liveUrl={shell.liveUrl} />;
}

/** 投注单（悬浮按钮 + 弹窗）：玩法时段名等来自语言文件 */
async function ShellBetting() {
  return <BetHost language={await getBetLanguage()} />;
}

/**
 * 与 game-sport-h5 一致的页面外壳：底部导航、投注单、全局弹窗（含登出提示）、toast。
 * 页面和底部导航都要等公共配置（getShellData，缓存几分钟），都放在 Suspense 里：
 * 缓存命中时预渲染照常输出完整页面；缓存过期需要重新请求后端时先显示加载动画，不阻塞整页
 * （否则开发模式会报“uncached data during prerendering”）。
 * 底部导航按当前路径决定是否显示，动态路由（如赛事详情）的路径要到请求时才知道，也需要 Suspense。
 */
export default function H5Layout({ children }: LayoutProps<"/">) {
  return (
    <div className="h5-root">
      <Suspense fallback={<FullPageLoading />}>{children}</Suspense>
      <Suspense fallback={null}>
        <ShellTabs />
      </Suspense>
      <Suspense fallback={null}>
        <ShellBetting />
      </Suspense>
      <AnnouncementHost />
      <ServiceHelpHost />
      <ModalHost />
      <SessionExpiredHost />
      <Toaster toastOptions={{ style: { maxWidth: "100%", borderRadius: "40px" } }} />
    </div>
  );
}
