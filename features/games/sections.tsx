"use client";

import { useRouter } from "next/navigation";
import { alertModal } from "@/features/shell/modal";
import { fileUrl } from "@/lib/h5/files";
import { useGameContext } from "./context";
import { useGameEntry } from "./use-game-entry";
import { CATEGORY_ORDER, type GameCategory, type GameCategoryData, type GameSupplier } from "./types";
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
  const { doGameEntry } = useGameEntry();

  const handleClick = async (el: GameSupplier) => {
    // 2Q 自营体育：进入体育首页
    if (el.gameCode === "2Q") {
      router.push("/sports");
      return;
    }
    // 没有二级列表：直接进入游戏
    if (!(Number(el.gameLevel) > 1)) {
      const result = await doGameEntry({
        item: {
          casinoName: el.platform,
          gameCode: el.gameCode,
          gameType: el.gameType,
          gameCategory: el.gameCategory,
        },
      });
      if (result instanceof Error) void alertModal(result.message, { autoClose: 4000, closeOnMaskClick: true });
      return;
    }
    // 有二级列表：进入厂商游戏列表
    router.push(`/games?${new URLSearchParams({ category, supplier: el.key })}`);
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
  const { games } = useGameContext();
  return (
    <div className={styles.sections}>
      {CATEGORY_ORDER.map((k) => {
        const item = games[k];
        return item?.items.length ? <Section key={k} category={k} item={item} /> : null;
      })}
    </div>
  );
}
