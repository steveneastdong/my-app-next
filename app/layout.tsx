import type { Metadata, Viewport } from "next";
import { Montserrat, Roboto } from "next/font/google";
import { QueryProvider } from "@/lib/query";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "vietnamese"],
});

const roboto = Roboto({
  variable: "--font-roboto",
  weight: ["400", "500", "700", "900"],
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "2Q - Trang nhà cái trực tiếp bóng đá chất lượng cao",
  description: "2Q là thương hiệu nhà cái nổi bật năm 2024. 2q.com trang trực tiếp bóng đá đường truyền mạnh tải nhanh.",
  other: { google: "notranslate" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#8EDDFD",
};

// 首屏渲染前判断是否隐藏顶部 App 下载条（用户关过、已下载、在 App 内），避免闪一下
const hideAppDownloadScript = `try{if(localStorage.getItem('isClose')==='1'||localStorage.getItem('isDown')==='1'||localStorage.getItem('fireToken')||window.flutter_inappwebview)document.documentElement.dataset.hideAppDownload='true'}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${montserrat.variable} ${roboto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: hideAppDownloadScript }} />
      </head>
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
