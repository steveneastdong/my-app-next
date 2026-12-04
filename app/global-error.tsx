"use client";

import { useEffect } from "react";

const button = {
  minWidth: 120,
  height: 40,
  padding: "0 16px",
  border: 0,
  borderRadius: 20,
  background: "#35c0ff",
  color: "#fff",
  fontSize: 13,
  fontWeight: 700,
} as const;

/**
 * 根布局出错时的兜底界面。它会替换整个文档，拿不到全局样式和字体，所以用内联样式。
 * 一般的页面错误由 app/(site)/error.tsx 处理，走到这里说明外壳本身出了问题。
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[h5] 页面外壳渲染出错：", error);
  }, [error]);

  return (
    <html lang="vi">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f0faff" }}>
        <title>2Q</title>
        <div
          role="alert"
          style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 30px", textAlign: "center" }}
        >
          <h2 style={{ margin: 0, fontSize: 18, color: "#484c6f" }}>Đã xảy ra lỗi</h2>
          <p style={{ margin: "8px 0 24px", fontSize: 13, color: "#5a5a5a" }}>Vui lòng thử lại sau</p>
          <button type="button" style={button} onClick={() => retry()}>
            THỬ LẠI
          </button>
        </div>
      </body>
    </html>
  );
}
