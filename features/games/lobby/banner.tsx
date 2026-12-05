"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { lazy, Suspense, type ReactNode } from "react";
import { preload } from "react-dom";
// 样式随首屏加载：静态第一帧复用了 Swiper 的类名
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { fileUrl } from "@/lib/files";
import { useHydrated } from "@/lib/hooks";
import { getBanners } from "../core/api";
import type { BannerItem } from "../core/types";
import styles from "./banner.module.css";

/** 真正的轮播，水合后才加载（Swiper 不进首屏 JS） */
const SwiperCarousel = lazy(() => import("./banner-swiper"));

/** 图片宽度（设计稿 px），与 banner.module.css 里 .swiper-slide 和下面图片的 w-674 一致 */
const SLIDE_WIDTH = 674;

/** 一张轮播图；静态第一帧和 Swiper 用同一份 */
type Slide = { key: string; node: ReactNode };

/** 轮播的 coverflow 参数，Swiper 和静态第一帧共用 */
const COVERFLOW = { rotate: 50, stretch: 0, depth: 200, modifier: 1, slideShadows: false };

/**
 * 服务端渲染的轮播第一帧：复用 Swiper 自己的类名和样式，按 coverflow 效果在第 0 张时的计算结果
 * 写死每张图的 3D 变换，画面与 Swiper 初始化后完全一致，浏览器接管时不会跳动。
 * （Swiper 渲染时会读取当前时间，不能直接放进预渲染的静态页面）
 */
function StaticCoverflow({ slides }: { slides: Slide[] }) {
  return (
    <div className={`swiper swiper-coverflow swiper-3d swiper-initialized swiper-horizontal ${styles.swiperInner}`}>
      {/* centeredSlides：把第一张移到正中，偏移 = (容器宽 - 图片宽) / 2；translate 的百分比相对 wrapper 自身（与容器同宽） */}
      <div className="swiper-wrapper" style={{ transform: `translate3d(calc((100% - ${SLIDE_WIDTH} * var(--spacing)) / 2), 0px, 0px)` }}>
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            className={`swiper-slide${i === 0 ? " swiper-slide-active" : i === 1 ? " swiper-slide-next" : ""}`}
            style={{
              transform: `translate3d(0px, 0px, ${-COVERFLOW.depth * i * COVERFLOW.modifier}px) rotateX(0deg) rotateY(${-COVERFLOW.rotate * i * COVERFLOW.modifier}deg) scale(1)`,
              zIndex: 1 - i,
            }}
          >
            {slide.node}
          </div>
        ))}
      </div>
      <div className="swiper-pagination swiper-pagination-clickable swiper-pagination-bullets swiper-pagination-horizontal">
        {slides.map((slide, i) => (
          <span key={slide.key} className={`swiper-pagination-bullet${i === 0 ? " swiper-pagination-bullet-active" : ""}`} />
        ))}
      </div>
    </div>
  );
}

/** 大厅顶部的 3D 轮播 Banner，对应 h5 pages/game/components/Banner */
export function Banner({ initialList }: { initialList: BannerItem[] | null }) {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ["games", "banners"],
    queryFn: ({ signal }) => getBanners(signal),
    enabled: initialList === null,
    staleTime: Infinity,
  });
  const list = initialList ?? data ?? [];
  // 预渲染和水合时输出静态第一帧，水合完成后再换成真正的 Swiper
  const hydrated = useHydrated();

  // 第一张 Banner 是首屏最大的元素，又是 CSS 背景图（浏览器扫描 HTML 时发现不了），提前加载
  if (list[0]) preload(fileUrl(list[0].bannerUrl), { as: "image", fetchPriority: "high" });

  const jumpPage = (link?: string) => {
    if (!link) return;
    if (link.startsWith("/promo")) {
      router.push(`/promotionDetail/${link.split("id=")[1]}`);
    } else {
      window.location.assign(link);
    }
  };

  const slides: Slide[] = list.map((el) => ({
    key: el.id,
    node: <div className="flex h-297 w-674 cursor-pointer flex-col justify-end overflow-visible radius-16 bg-[length:100%_100%] bg-center bg-no-repeat" style={{ backgroundImage: `url(${fileUrl(el.bannerUrl)})` }} onClick={() => jumpPage(el.link)} />,
  }));

  if (slides.length === 1) {
    return <div className="relative mt-18 flex h-360 justify-center">{slides[0].node}</div>;
  }

  const staticFrame = <StaticCoverflow slides={slides} />;

  return (
    <div className="relative mt-18 h-360">
      {hydrated ? (
        <Suspense fallback={staticFrame}>
          <SwiperCarousel className={styles.swiperInner} coverflow={COVERFLOW} slides={slides} />
        </Suspense>
      ) : (
        staticFrame
      )}
    </div>
  );
}
