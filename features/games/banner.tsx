"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { fileUrl } from "@/lib/h5/files";
import { getBannerList } from "./api";
import type { BannerItem } from "./types";
import styles from "./banner.module.scss";

/** 图片宽度（设计稿 px），与 banner.module.scss 里 .swiper-slide / .item 的 674px 一致 */
const SLIDE_WIDTH = 674;

const noopSubscribe = () => () => {};

/** 与下方 Swiper 的 coverflowEffect 保持一致，静态第一帧按同样的参数计算 */
const COVERFLOW = { rotate: 50, stretch: 0, depth: 200, modifier: 1, slideShadows: false };

/**
 * 服务端渲染的轮播第一帧：复用 Swiper 自己的类名和样式，按 coverflow 效果在第 0 张时的计算结果
 * 写死每张图的 3D 变换，画面与 Swiper 初始化后完全一致，浏览器接管时不会跳动。
 * （Swiper 渲染时会读取当前时间，不能直接放进预渲染的静态页面）
 */
function StaticCoverflow({ count, renderSlide }: { count: number; renderSlide: (index: number) => ReactNode }) {
  return (
    <div className={`swiper swiper-coverflow swiper-3d swiper-initialized swiper-horizontal ${styles.swiperInner}`}>
      {/* centeredSlides：把第一张移到正中，偏移 = (容器宽 - 图片宽) / 2；translate 的百分比相对 wrapper 自身（与容器同宽） */}
      <div className="swiper-wrapper" style={{ transform: `translate3d(calc((100% - ${SLIDE_WIDTH} * var(--h5-px)) / 2), 0px, 0px)` }}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className={`swiper-slide${i === 0 ? " swiper-slide-active" : i === 1 ? " swiper-slide-next" : ""}`}
            style={{
              transform: `translate3d(0px, 0px, ${-COVERFLOW.depth * i * COVERFLOW.modifier}px) rotateX(0deg) rotateY(${-COVERFLOW.rotate * i * COVERFLOW.modifier}deg) scale(1)`,
              zIndex: 1 - i,
            }}
          >
            {renderSlide(i)}
          </div>
        ))}
      </div>
      <div className="swiper-pagination swiper-pagination-clickable swiper-pagination-bullets swiper-pagination-horizontal">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`swiper-pagination-bullet${i === 0 ? " swiper-pagination-bullet-active" : ""}`} />
        ))}
      </div>
    </div>
  );
}

/** 大厅顶部的 3D 轮播 Banner，对应 h5 pages/game/components/Banner */
export function Banner({ initialList }: { initialList: BannerItem[] | null }) {
  const router = useRouter();
  const [fetched, setFetched] = useState<BannerItem[]>([]);
  const list = initialList ?? fetched;
  // 预渲染和水合时输出静态第一帧，水合完成后再换成真正的 Swiper
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (initialList) return;
    let cancelled = false;
    getBannerList()
      .then((res) => !cancelled && setFetched([...(res.data?.list ?? [])].sort((a, b) => a.bannerSort - b.bannerSort)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialList]);

  const jumpPage = (link?: string) => {
    if (!link) return;
    if (link.startsWith("/promo")) {
      router.push(`/promotionDetail/${link.split("id=")[1]}`);
    } else {
      window.location.assign(link);
    }
  };

  const slide = (el: BannerItem) => (
    <div className={styles.item} style={{ backgroundImage: `url(${fileUrl(el.bannerUrl)})` }} onClick={() => jumpPage(el.link)} />
  );

  if (list.length === 1) {
    return <div className={styles.single}>{slide(list[0])}</div>;
  }

  if (!hydrated) {
    return (
      <div className={styles.wrapper}>
        <StaticCoverflow count={list.length} renderSlide={(i) => slide(list[i])} />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <Swiper
        effect="coverflow"
        grabCursor
        centeredSlides
        slidesPerView="auto"
        coverflowEffect={COVERFLOW}
        modules={[Autoplay, EffectCoverflow, Pagination]}
        className={styles.swiperInner}
        pagination={{ clickable: true }}
        autoplay={{ delay: 10000, disableOnInteraction: false }}
      >
        {list.map((el) => (
          <SwiperSlide key={el.id}>{slide(el)}</SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
