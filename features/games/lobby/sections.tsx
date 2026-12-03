"use client";

import { useRouter } from "next/navigation";
import { fileUrl } from "@/lib/h5/files";
import { CATEGORY_ORDER } from "../core/build-games";
import { useGames } from "../core/context";
import { gameListHref, hasSubList, isSelfSports } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import styles from "./sections.module.scss";

/**
 * 厂商入口图：图片加载完成前显示骨架闪烁（对应 h5 ProgressiveImage + Skeleton）。
 * 纯 CSS 实现：骨架在底层，图片盖在上面，图片加载完自然盖住骨架。
 * 不依赖 JS 判断加载状态，服务端返回的 HTML 里就是完整图片，脚本加载前也能显示。
 */
function SupplierTile({ item, onClick }: { item: GameSupplier; onClick: () => void }) {
  const maintenance = item.status === 0;

  return (
    <div className={`${styles.item} ${maintenance ? styles.maintenance : ""}`} onClick={maintenance ? undefined : onClick}>
      <img className={styles.cover} src={fileUrl(item.icon)} alt="" />
      {maintenance && <div className={styles.btnMaintenance} />}
    </div>
  );
}

function Section({ item, category }: { item: GameCategoryData; category: GameCategory }) {
  const router = useRouter();
  const { enterGame } = useGameEntry();

  const handleClick = (el: GameSupplier) => {
    if (isSelfSports(el)) router.push("/sports");
    else if (hasSubList(el)) router.push(gameListHref(category, el.key));
    // 没有二级列表：直接进入游戏
    else void enterGame({ item: { casinoName: el.platform, gameCode: el.gameCode, gameType: el.gameType, gameCategory: el.gameCategory } });
  };

  return (
    <div className={styles.section}>
      <div className={styles.title}>
        <div>
          <span>{item.label}</span>
        </div>
      </div>
      <div className={styles.list}>
        {item.items.map((el) => (
          <SupplierTile key={el.key} item={el} onClick={() => handleClick(el)} />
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
      {CATEGORY_ORDER.map((k) => {
        const item = games[k];
        return item?.items.length ? <Section key={k} category={k} item={item} /> : null;
      })}
    </div>
  );
}
