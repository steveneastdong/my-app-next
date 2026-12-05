"use client";

import type { ComponentProps, CSSProperties } from "react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { BannerSlide } from "./banner-swiper";

/** Banner 的 Swiper 轮播，由 banner-swiper.tsx 在水合后按需加载（Swiper 的样式在那边随首屏引入） */
export default function BannerSwiperCarousel({
	className,
	style,
	coverflow,
	autoplayDelay,
	slides,
}: {
	className: string;
	style: CSSProperties;
	coverflow: ComponentProps<typeof Swiper>["coverflowEffect"];
	autoplayDelay: number;
	slides: BannerSlide[];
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
			style={style}
			pagination={{ clickable: true }}
			autoplay={{ delay: autoplayDelay, disableOnInteraction: false }}
		>
			{slides.map((el) => (
				<SwiperSlide key={el.key}>{el.node}</SwiperSlide>
			))}
		</Swiper>
	);
}
