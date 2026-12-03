"use client";

import type { ComponentProps, ReactNode } from "react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

/** 大厅 Banner 的 Swiper 轮播，由 banner.tsx 在水合后按需加载（样式在 banner.tsx 里随首屏引入） */
export default function BannerSwiper({
  className,
  coverflow,
  slides,
}: {
  className: string;
  coverflow: ComponentProps<typeof Swiper>["coverflowEffect"];
  slides: { key: string; node: ReactNode }[];
}) {
  return (
    <Swiper
      effect="coverflow"
      grabCursor
      centeredSlides
      slidesPerView="auto"
      coverflowEffect={coverflow}
      modules={[Autoplay, EffectCoverflow, Pagination]}
      className={className}
      pagination={{ clickable: true }}
      autoplay={{ delay: 10000, disableOnInteraction: false }}
    >
      {slides.map((el) => (
        <SwiperSlide key={el.key}>{el.node}</SwiperSlide>
      ))}
    </Swiper>
  );
}
