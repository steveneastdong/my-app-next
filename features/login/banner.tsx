"use client";

import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { useHydrated } from "@/features/sports/hooks";
import { fileUrl } from "@/lib/h5/files";
import styles from "./styles/banner.module.scss";

export type LoginBanner = { id: number; picUrl: string };

/** 登录页顶部轮播，对应 h5 mine/components/Banner（与 h5 一样，没有图片时只占位） */
export function Banner({ list }: { list: LoginBanner[] }) {
  const hydrated = useHydrated();
  return (
    <section className={styles.wrapper}>
      {/* Swiper 渲染时会读取当前时间，不能放进预渲染：先输出第一张图（每张占满宽度，与 Swiper 第一帧一致），浏览器接管后再换成轮播 */}
      {list.length > 0 && !hydrated && (
        <div className={styles.swiperInner}>
          <div className={styles.item} style={{ backgroundImage: `url(${fileUrl(list[0].picUrl)})` }} />
        </div>
      )}
      {list.length > 0 && hydrated && (
        <Swiper
          autoplay={{ delay: 2500, disableOnInteraction: false }}
          effect="coverflow"
          grabCursor
          centeredSlides
          slidesPerView="auto"
          coverflowEffect={{ rotate: 50, stretch: 0, depth: 200, modifier: 1, slideShadows: false }}
          modules={[Autoplay, EffectCoverflow, Pagination]}
          className={styles.swiperInner}
          pagination={{ clickable: true }}
        >
          {list.map((el) => (
            <SwiperSlide key={el.id}>
              <div className={styles.item} style={{ backgroundImage: `url(${fileUrl(el.picUrl)})` }} />
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </section>
  );
}
