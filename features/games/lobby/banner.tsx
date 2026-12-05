"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { preload } from "react-dom";
import { fileUrl } from "@/lib/files";
import { BannerSwiper, type BannerSlide } from "@/ui/banner-swiper";
import { getBanners } from "../core/api";
import type { BannerItem } from "../core/types";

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

  const slides: BannerSlide[] = list.map((el) => ({
    key: el.id,
    node: <div className="flex h-297 w-674 cursor-pointer flex-col justify-end overflow-visible radius-16 bg-[length:100%_100%] bg-center bg-no-repeat" style={{ backgroundImage: `url(${fileUrl(el.bannerUrl)})` }} onClick={() => jumpPage(el.link)} />,
  }));

  if (slides.length === 1) {
    return <div className="relative mt-18 flex h-360 justify-center">{slides[0].node}</div>;
  }

  return (
    <div className="relative mt-18 h-360">
      {/* 图片宽 674，与上面图片的 w-674 一致 */}
      <BannerSwiper slides={slides} slideWidth={674} paginationSpace={63} autoplayDelay={10000} />
    </div>
  );
}
