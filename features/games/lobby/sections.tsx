"use client";

import Link from "next/link";
import { fileUrl } from "@/lib/h5/files";
import { CATEGORY_ORDER } from "../core/build-games";
import { useGames } from "../core/games-provider";
import { gameListHref, hasSubList, isSelfSports } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import styles from "./sections.module.scss";

/**
 * 厂商入口图：图片加载完成前显示骨架闪烁（对应 h5 ProgressiveImage + Skeleton）。
 * 纯 CSS 实现：骨架在底层，图片盖在上面，图片加载完自然盖住骨架。
 * 不依赖 JS 判断加载状态，服务端返回的 HTML 里就是完整图片，脚本加载前也能显示。
 *
 * 首屏以外的分类图片懒加载（eager 为 false），滚动到附近才请求。
 * 有站内页面的厂商（href）渲染成链接，Next 会提前预取目标页面；没有二级列表的厂商点击后直接进入游戏（onEnter）。
 */
function SupplierTile({ item, href, eager, onEnter }: { item: GameSupplier; href?: string; eager: boolean; onEnter: () => void }) {
  const cover = <img className={styles.cover} src={fileUrl(item.icon)} alt="" loading={eager ? undefined : "lazy"} />;

  if (item.status === 0) {
    return (
      <div className={`${styles.item} ${styles.maintenance}`}>
        {cover}
        <div className={styles.btnMaintenance} />
      </div>
    );
  }
  if (href) {
    return (
      <Link className={styles.item} href={href} aria-label={item.name}>
        {cover}
      </Link>
    );
  }
  return (
    <div className={styles.item} onClick={onEnter}>
      {cover}
    </div>
  );
}

/** eager：第一个分类在首屏内，图片立即加载 */
function Section({ item, category, eager }: { item: GameCategoryData; category: GameCategory; eager: boolean }) {
  const { enterGame } = useGameEntry();

  /** 站内页面的地址：自营体育去体育首页，有二级列表的去厂商列表；其余没有站内页面 */
  const hrefOf = (el: GameSupplier) => (isSelfSports(el) ? "/sports" : hasSubList(el) ? gameListHref(category, el.key) : undefined);
  const enter = (el: GameSupplier) =>
    void enterGame({ item: { casinoName: el.platform, gameCode: el.gameCode, gameType: el.gameType, gameCategory: el.gameCategory } });

  return (
    <div className={styles.section}>
      <div className={styles.title}>
        <div>
          <span>{item.label}</span>
        </div>
      </div>
      <div className={styles.list}>
        {item.items.map((el) => (
          <SupplierTile key={el.key} item={el} href={hrefOf(el)} eager={eager} onEnter={() => enter(el)} />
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
        <Section key={k} category={k} item={games[k]!} eager={i === 0} />
      ))}
    </div>
  );
}
