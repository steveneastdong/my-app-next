import type { Metadata } from "next";
import { Suspense } from "react";
// 赔率区沿用 Swiper 的类名和样式。样式必须在页面外壳里引入：
// 放在请求时渲染的组件里引入会触发开发期“预渲染遇到未缓存数据”的校验报错
import "swiper/css";
import "swiper/css/scrollbar";
import { getShellData } from "@/features/shell/core/server";
import { WithHeader } from "@/features/shell/with-header";
import { getSportsInitial, getSportsLanguage } from "@/features/sports/core/server";
import { SportsFallback, SportsView } from "@/features/sports/sports-view";

export const metadata: Metadata = { title: "Thể Thao - 2Q" };

/** 赔率实时变化的部分：请求时取数渲染（数据只缓存几秒），在页面外壳里以流式方式补上 */
async function SportsContent() {
  const [initial, language] = await Promise.all([getSportsInitial(), getSportsLanguage()]);
  return <SportsView initial={initial} language={language} />;
}

/**
 * 体育列表 /sports，对应 h5 pages/sports。
 * 页头预渲染为静态外壳；分类统计、赛事列表、热门赛事在服务端取到首屏数据直接输出 HTML，之后由浏览器定时刷新。
 */
export default async function SportsPage() {
  const shell = await getShellData();
  return (
    <WithHeader data={shell} className="app-match-list">
      <Suspense fallback={<SportsFallback />}>
        <SportsContent />
      </Suspense>
    </WithHeader>
  );
}
