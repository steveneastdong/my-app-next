import { Toaster } from "react-hot-toast";
import "@/styles/h5/base.scss";
import { ModalHost } from "@/features/shell/modal";
import { getShellData } from "@/features/shell/server";
import { Tabs } from "@/features/shell/tabs";

/** 与 game-sport-h5 一致的页面外壳：底部导航、全局弹窗、toast */
export default async function H5Layout({ children }: LayoutProps<"/">) {
  const shell = await getShellData();
  return (
    <div className="h5-root">
      {children}
      <Tabs liveUrl={shell.liveUrl} />
      <ModalHost />
      <Toaster toastOptions={{ style: { maxWidth: "100%", borderRadius: "40px" } }} />
    </div>
  );
}
