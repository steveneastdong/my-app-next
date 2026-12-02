"use client";

import { useEffect, useState } from "react";
import backSvg from "@/assets/h5/common/svg/back.svg";
import iconMenu from "@/assets/h5/common/svg/icon-menu.svg";
import searchSvg from "@/assets/h5/common/svg/search.svg";
import { fileUrl } from "@/lib/h5/files";
import type { GameCategoryData } from "./types";
import { useGameQuery } from "./use-game-query";
import styles from "./list-header.module.scss";

/** 切换厂商的全屏菜单 */
function MenuOverlay({
  category,
  onClose,
  onChange,
}: {
  category: GameCategoryData;
  onClose: () => void;
  onChange: (key: string) => void;
}) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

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
                <div className={el.status === 0 ? styles.maintenance : styles.inner} onClick={() => el.status !== 0 && onChange(el.key)}>
                  <div className={styles.inner}>
                    <div className={styles.logo}>
                      <img src={fileUrl(el.logo)} alt="logo" />
                    </div>
                    <div className={styles.name}>{el.name}</div>
                  </div>
                  {el.status === 0 && <div className={styles.btnMaintenance} />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 游戏列表页顶部：分类头图、返回、切换厂商、搜索。对应 h5 pages/game/List/components/Header */
export function ListHeader({ keywords, onKeywordsChange }: { keywords: string; onKeywordsChange: (v: string) => void }) {
  const [showMenu, setShowMenu] = useState(false);
  const { goBack, goTo, currentCategory, currentSupplier } = useGameQuery();

  return (
    <>
      <div className={styles.header}>
        <div className={styles.main} style={{ backgroundImage: currentCategory?.banner ? `url(${currentCategory.banner})` : undefined }}>
          <div className={styles.inner}>
            <a className={styles.backwards} onClick={goBack} aria-label="Quay lại">
              <img src={backSvg.src} alt="" />
            </a>
            <a className={styles.more} onClick={() => setShowMenu(true)} aria-label="Menu">
              <img src={iconMenu.src} alt="" />
            </a>
            <div className={styles.title}>{currentSupplier?.name || ""}</div>
          </div>
        </div>

        <label className={styles.search}>
          <img className={styles.icon} src={searchSvg.src} alt="" />
          <input type="text" placeholder="Tìm kiếm..." value={keywords} onChange={(e) => onKeywordsChange(e.target.value)} />
        </label>
      </div>
      {showMenu && currentCategory && (
        <MenuOverlay
          category={currentCategory}
          onClose={() => setShowMenu(false)}
          onChange={(key) => {
            goTo({ supplier: key });
            setShowMenu(false);
          }}
        />
      )}
    </>
  );
}
