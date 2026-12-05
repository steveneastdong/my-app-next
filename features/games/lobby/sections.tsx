"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import maintenanceButton from "@/assets/h5/game/img/button-maintenance.png";
import { fileUrl } from "@/lib/files";
import { CATEGORY_ORDER } from "../core/build-games";
import { useGames } from "../core/games-provider";
import { supplierAction } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";

type ImageLoading = "eager" | "lazy";

/**
 * 厂商入口图：图片加载完成前显示骨架闪烁（对应 h5 ProgressiveImage + Skeleton）。
 * 纯 CSS 实现：骨架在底层（.item 的背景），图片盖在上面，加载完自然盖住骨架，不依赖 JS。
 */
/**
 * 厂商卡片的外框。::after 是图片加载前的骨架扫光，图片（z-1）加载出来后盖在上面。
 * 扫光的起点写成 transform：动画改的是 transform，用 Tailwind 的 -translate-x-full（translate 属性）会和动画叠加
 */
const TILE =
  "relative aspect-[1.09] overflow-hidden radius-15 bg-[#0000001f] shadow-[0_0_--spacing(15)_0_rgba(0,102,255,0.25)] after:absolute after:inset-0 after:animate-shimmer after:bg-[linear-gradient(90deg,transparent,#eee,transparent)] after:content-[''] after:[transform:translateX(-100%)]";

/** 维护按钮图片交给 ::before 当背景，地址通过 CSS 变量传进去 */
const MAINTENANCE_IMAGE = { "--maintenance-image": `url(${maintenanceButton.src})` } as CSSProperties;

function TileCover({ item, loading }: { item: GameSupplier; loading: ImageLoading }) {
  return <img className="pointer-events-none absolute inset-0 z-1 block size-full object-cover object-[0_0]" src={fileUrl(item.icon)} alt="" loading={loading} />;
}

/** 维护中：置灰，不能点击 */
function MaintenanceTile({ children }: { children: ReactNode }) {
  return (
    <div className={`${TILE} cursor-default`}>
      {children}
      <div
        className="absolute z-2 flex size-full items-center justify-center bg-[rgba(111,111,111,0.64)] before:h-50 before:w-172 before:bg-(image:--maintenance-image) before:bg-contain before:bg-center before:bg-no-repeat before:drop-shadow-[0_0_--spacing(7)_rgba(0,0,0,0.34)] before:content-['']"
        style={MAINTENANCE_IMAGE}
      />
    </div>
  );
}

/** 有站内页面（体育首页、厂商列表）：渲染成链接，Next 会提前预取目标页面 */
function LinkTile({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link className={`${TILE} cursor-pointer`} href={href} aria-label={label}>
      {children}
    </Link>
  );
}

/** 没有二级列表：点击直接进入游戏 */
function EnterTile({ item, children }: { item: GameSupplier; children: ReactNode }) {
  const { enterGame } = useGameEntry();
  const enter = () =>
    void enterGame({ item: { casinoName: item.platform, gameCode: item.gameCode, gameType: item.gameType, gameCategory: item.gameCategory } });

  return (
    <div className={`${TILE} cursor-pointer`} onClick={enter}>
      {children}
    </div>
  );
}

/** 厂商入口：按点击行为（见 supplierAction）选择对应的形态 */
function SupplierTile({ category, item, loading }: { category: GameCategory; item: GameSupplier; loading: ImageLoading }) {
  const cover = <TileCover item={item} loading={loading} />;
  const action = supplierAction(category, item);

  switch (action.type) {
    case "maintenance":
      return <MaintenanceTile>{cover}</MaintenanceTile>;
    case "link":
      return (
        <LinkTile href={action.href} label={item.name}>
          {cover}
        </LinkTile>
      );
    case "enter":
      return <EnterTile item={item}>{cover}</EnterTile>;
  }
}

/** 一个分类；imageLoading：第一个分类在首屏内立即加载图片，其余滚动到附近才加载 */
function Section({ item, category, imageLoading }: { item: GameCategoryData; category: GameCategory; imageLoading: ImageLoading }) {
  return (
    <div className="mt-42 first-of-type:-mt-16">
      <div className="mb-22 flex items-center justify-start">
        {/* ::before 是标题文字下方的蓝色斜条，文字（z-1）压在它上面 */}
        <div className="relative fs-27 leading-36 font-bold before:absolute before:right-0 before:bottom-4 before:left-0 before:h-9 before:-skew-x-20 before:bg-primary before:content-['']">
          <span className="relative z-1">{item.label}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-x-20 gap-y-15">
        {item.items.map((el) => (
          <SupplierTile key={el.key} category={category} item={el} loading={imageLoading} />
        ))}
      </div>
    </div>
  );
}

/** 大厅分类列表，对应 h5 pages/game/components/Sections */
export function Sections() {
  const games = useGames();
  return (
    <div className="mx-28 pt-5 pb-90">
      {CATEGORY_ORDER.filter((k) => games[k]?.items.length).map((k, i) => (
        <Section key={k} category={k} item={games[k]!} imageLoading={i === 0 ? "eager" : "lazy"} />
      ))}
    </div>
  );
}
