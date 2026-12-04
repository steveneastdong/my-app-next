"use client";

import { useEffect } from "react";
import { ErrorView, errorButton, errorButtonSecondary } from "@/features/shell/error-view";

/**
 * 页面渲染出错时的兜底界面（h5 没有对应页面，出错时是白屏）。
 * 放在 (site) 布局里面，底部导航、弹窗等外壳仍然可用；retry 会重新取数并渲染出错的页面。
 */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[h5] 页面渲染出错：", error);
  }, [error]);

  return (
    <ErrorView title="Đã xảy ra lỗi" desc="Vui lòng thử lại sau">
      <button type="button" className={errorButton} onClick={() => retry()}>
        THỬ LẠI
      </button>
      {/* 整页跳转：出错后客户端状态可能已损坏，重新加载更稳妥 */}
      <a className={errorButtonSecondary} href="/sports">
        TRANG CHỦ
      </a>
    </ErrorView>
  );
}
