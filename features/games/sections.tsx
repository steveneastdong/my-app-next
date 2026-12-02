"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { alertModal } from "@/features/shell/modal";
import { fileUrl } from "@/lib/h5/files";
import { useGameContext } from "./context";
import { useGameEntry } from "./use-game-entry";
import { CATEGORY_ORDER, type GameCategory, type GameCategoryData, type GameSupplier } from "./types";
import styles from "./sections.module.scss";

/** 厂商入口图：图片加载完成前显示骨架闪烁（对应 h5 ProgressiveImage + Skeleton） */
function SupplierTile({ item, onClick }: { item: GameSupplier; onClick: () => void }) {
  const src = fileUrl(item.icon);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;
  const maintenance = item.status === 0;

  return (
    <div
      className={`${styles.item} ${maintenance ? styles.maintenance : ""} ${loaded ? "" : styles.skeleton}`}
      style={loaded ? { backgroundImage: `url(${src})` } : undefined}
      onClick={maintenance ? undefined : onClick}
    >
      {/* 隐藏的 img 用于探测图片加载完成 */}
      {!loaded && (
        <img
          className={styles.probe}
          src={src}
          alt=""
          // 预渲染的 img 可能在水合前就加载完，onLoad 不会再触发，挂载时补查一次
          ref={(el) => {
            if (el?.complete && el.naturalWidth) setLoadedSrc(src);
          }}
          onLoad={() => setLoadedSrc(src)}
        />
      )}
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
