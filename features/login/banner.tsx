"use client";

import { fileUrl } from "@/lib/files";
import { BannerSwiper } from "@/ui/banner-swiper";
import styles from "./banner.module.scss";

export type LoginBanner = { id: number; picUrl: string };

/** 登录页顶部轮播，对应 h5 mine/components/Banner（与 h5 一样，没有图片时只占位） */
export function Banner({ list }: { list: LoginBanner[] }) {
  return (
    <section className={styles.wrapper}>
      {list.length > 0 && (
        <BannerSwiper
          slides={list.map((el) => ({
            key: String(el.id),
            node: <div className={styles.item} style={{ backgroundImage: `url(${fileUrl(el.picUrl)})` }} />,
          }))}
          paginationSpace={80}
          autoplayDelay={2500}
        />
      )}
    </section>
  );
}
