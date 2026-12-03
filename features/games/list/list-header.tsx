"use client";

import Link from "next/link";
import { useState } from "react";
import backSvg from "@/assets/h5/common/svg/back.svg";
import iconMenu from "@/assets/h5/common/svg/icon-menu.svg";
import searchSvg from "@/assets/h5/common/svg/search.svg";
import { fileUrl } from "@/lib/h5/files";
import { useLockBodyScroll } from "@/lib/h5/hooks";
import { gameListHref, isMaintenance } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useKeywordsInput } from "./list-keywords";
import { useGameQuery } from "./list-query";
import styles from "./list-header.module.scss";

function SupplierCard({ item }: { item: GameSupplier }) {
  return (
    <div className={styles.inner}>
      <div className={styles.logo}>
        <img src={fileUrl(item.logo)} alt="logo" />
      </div>
      <div className={styles.name}>{item.name}</div>
    </div>
  );
}

function MenuOverlay({ categoryId, category, onClose }: { categoryId: GameCategory; category: GameCategoryData; onClose: () => void }) {
  useLockBodyScroll();

  return (
    <div className={styles.menuOverlay}>
      <div>
        <div className={styles.close}>
          <a onClick={onClose} aria-label="Đóng" />
        </div>
        <div className={styles.list}>
          <div>
            {category.items.map((el) => (
              <div className={styles.item} key={el.key}>
                {isMaintenance(el) ? (
                  <div className={styles.maintenance}>
                    <SupplierCard item={el} />
                    <div className={styles.btnMaintenance} />
                  </div>
                ) : (
                  <Link className={styles.inner} href={gameListHref(categoryId, el.key)} onClick={onClose}>
                    <SupplierCard item={el} />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 游戏列表页顶部：分类头图、返回、切换厂商、搜索。对应 h5 pages/game/List/components/Header */
export function ListHeader() {
  const [showMenu, setShowMenu] = useState(false);
  const { keywords, setKeywords } = useKeywordsInput();
  const { category, currentCategory, currentSupplier } = useGameQuery();

  return (
    <>
      <div className={styles.header}>
        <div className={styles.main} style={{ backgroundImage: currentCategory?.banner ? `url(${currentCategory.banner})` : undefined }}>
          <div className={styles.inner}>
            <Link className={styles.backwards} href="/games" aria-label="Quay lại">
              <img src={backSvg.src} alt="" />
            </Link>
            <a className={styles.more} onClick={() => setShowMenu(true)} aria-label="Menu">
              <img src={iconMenu.src} alt="" />
            </a>
            <div className={styles.title}>{currentSupplier?.name || ""}</div>
          </div>
        </div>

        <label className={styles.search}>
          <img className={styles.icon} src={searchSvg.src} alt="" />
          <input type="text" placeholder="Tìm kiếm..." value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </label>
      </div>
      {showMenu && currentCategory && (
        <MenuOverlay categoryId={category} category={currentCategory} onClose={() => setShowMenu(false)} />
      )}
    </>
  );
}
