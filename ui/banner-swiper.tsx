"use client";

import { lazy, Suspense, type CSSProperties, type ReactNode } from "react";
// 样式随首屏加载：静态第一帧复用了 Swiper 的类名
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { useHydrated } from "@/lib/hooks";
import styles from "./banner-swiper.module.css";

/** 真正的轮播，水合后才加载（Swiper 不进首屏 JS） */
const Carousel = lazy(() => import("./banner-swiper-carousel"));

/** 一张轮播图；静态第一帧和 Swiper 用同一份 */
export type BannerSlide = { key: string; node: ReactNode };

/** 轮播的 coverflow 参数，Swiper 和静态第一帧共用 */
const COVERFLOW = { rotate: 50, stretch: 0, depth: 200, modifier: 1, slideShadows: false };

/**
 * 服务端渲染的轮播第一帧：复用 Swiper 自己的类名和样式，按 coverflow 效果在第 0 张时的计算结果
 * 写死每张图的 3D 变换，画面与 Swiper 初始化后完全一致，浏览器接管时不会跳动。
 * （Swiper 渲染时会读取当前时间，不能直接放进预渲染的静态页面）
 */
function StaticCoverflow({ slides, style }: { slides: BannerSlide[]; style: CSSProperties }) {
  return (
    <div className={`swiper swiper-coverflow swiper-3d swiper-initialized swiper-horizontal ${styles.root}`} style={style}>
      {/* centeredSlides：把第一张移到正中，偏移 = (容器宽 - 图片宽) / 2；translate 的百分比相对 wrapper 自身（与容器同宽） */}
      <div className="swiper-wrapper" style={{ transform: "translate3d(calc((100% - var(--banner-slide-width)) / 2), 0px, 0px)" }}>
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

/**
 * 3D 轮播 Banner（coverflow 效果、底部圆点、自动切换），对应 h5 游戏大厅和登录页的 Banner。
 * 预渲染和水合时输出静态第一帧，水合完成后再换成真正的 Swiper。
 */
export function BannerSwiper({
  slides,
  slideWidth,
  paginationSpace,
  autoplayDelay,
}: {
  slides: BannerSlide[];
  /** 每张图的宽度（设计稿 px）；不传时占满整行 */
  slideWidth?: number;
  /** 图片下方留给圆点的高度（设计稿 px） */
  paginationSpace: number;
  /** 自动切到下一张的间隔（毫秒） */
  autoplayDelay: number;
}) {
  const hydrated = useHydrated();
  const style = {
    "--banner-slide-width": slideWidth === undefined ? "100%" : `calc(var(--spacing) * ${slideWidth})`,
    "--banner-pagination-space": `calc(var(--spacing) * ${paginationSpace})`,
  } as CSSProperties;
  const staticFrame = <StaticCoverflow slides={slides} style={style} />;
  if (!hydrated) return staticFrame;

  return (
    <Suspense fallback={staticFrame}>
      <Carousel className={styles.root} style={style} coverflow={COVERFLOW} autoplayDelay={autoplayDelay} slides={slides} />
    </Suspense>
  );
}
