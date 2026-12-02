"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { fileUrl } from "@/lib/h5/files";
import { getBannerList } from "./api";
import type { BannerItem } from "./types";
import styles from "./banner.module.scss";

const noopSubscribe = () => () => {};

/** 大厅顶部的 3D 轮播 Banner，对应 h5 pages/game/components/Banner */
export function Banner({ initialList }: { initialList: BannerItem[] | null }) {
  const router = useRouter();
  const [fetched, setFetched] = useState<BannerItem[]>([]);
  const list = initialList ?? fetched;
  // Swiper 渲染时会读取当前时间，不能放进预渲染的 HTML；预渲染时先放第一张图占位，水合后再换成轮播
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

  if (list.length === 1 || (!hydrated && list.length > 0)) {
    return <div className={styles.single}>{slide(list[0])}</div>;
  }

  return (
    <div className={styles.wrapper}>
      <Swiper
        effect="coverflow"
        grabCursor
        centeredSlides
        slidesPerView="auto"
        coverflowEffect={{ rotate: 50, stretch: 0, depth: 200, modifier: 1, slideShadows: false }}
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
