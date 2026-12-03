"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { fileUrl } from "@/lib/h5/files";
import { CATEGORY_ORDER } from "../core/build-games";
import { useGames } from "../core/games-provider";
import { supplierAction } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import styles from "./sections.module.scss";

type ImageLoading = "eager" | "lazy";

/**
 * 厂商入口图：图片加载完成前显示骨架闪烁（对应 h5 ProgressiveImage + Skeleton）。
 * 纯 CSS 实现：骨架在底层（.item 的背景），图片盖在上面，加载完自然盖住骨架，不依赖 JS。
 */
function TileCover({ item, loading }: { item: GameSupplier; loading: ImageLoading }) {
  return <img className={styles.cover} src={fileUrl(item.icon)} alt="" loading={loading} />;
}

/** 维护中：置灰，不能点击 */
function MaintenanceTile({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.item} ${styles.maintenance}`}>
      {children}
      <div className={styles.btnMaintenance} />
    </div>
  );
}

/** 有站内页面（体育首页、厂商列表）：渲染成链接，Next 会提前预取目标页面 */
function LinkTile({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link className={styles.item} href={href} aria-label={label}>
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
    <div className={styles.item} onClick={enter}>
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
    <div className={styles.section}>
      <div className={styles.title}>
        <div>
          <span>{item.label}</span>
        </div>
      </div>
      <div className={styles.list}>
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
    <div className={styles.sections}>
      {CATEGORY_ORDER.filter((k) => games[k]?.items.length).map((k, i) => (
        <Section key={k} category={k} item={games[k]!} imageLoading={i === 0 ? "eager" : "lazy"} />
      ))}
    </div>
  );
}
