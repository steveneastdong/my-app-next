import type { Metadata } from "next";
import Link from "next/link";
// 404 页在 (site) 布局之外，h5 的基础样式（尺寸换算用的 --h5-px 等）要自己引入
import "@/styles/h5/base.scss";
import { ErrorView, errorButton } from "@/features/shell/error-view";

export const metadata: Metadata = { title: "404 - 2Q" };

/** 地址不存在时的页面（包括所有未匹配的路径） */
export default function NotFound() {
  return (
    <ErrorView title="Không tìm thấy trang" desc="Trang bạn truy cập không tồn tại hoặc đã bị xóa">
      <Link className={errorButton} href="/sports">
        TRANG CHỦ
      </Link>
    </ErrorView>
  );
}
