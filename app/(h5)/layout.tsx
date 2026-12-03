import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import "@/styles/h5/base.scss";
import { AnnouncementHost } from "@/features/login/announcement";
import { ModalHost } from "@/features/shell/modal";
import { ServiceHelpHost } from "@/features/shell/service-help";
import { getShellData } from "@/features/shell/server";
import { Tabs } from "@/features/shell/tabs";

/** 与 game-sport-h5 一致的页面外壳：底部导航、全局弹窗、toast */
export default async function H5Layout({ children }: LayoutProps<"/">) {
  const shell = await getShellData();
  return (
    <div className="h5-root">
      {children}
      {/* 底部导航按当前路径决定是否显示；动态路由（如赛事详情）的路径要到请求时才知道，需放在 Suspense 里 */}
      <Suspense fallback={null}>
        <Tabs liveUrl={shell.liveUrl} />
      </Suspense>
      <AnnouncementHost />
      <ServiceHelpHost />
      <ModalHost />
      <Toaster toastOptions={{ style: { maxWidth: "100%", borderRadius: "40px" } }} />
    </div>
  );
}
