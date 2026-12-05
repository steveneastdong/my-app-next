"use client";

import Link from "next/link";
import { useState } from "react";
import closeImage from "@/assets/h5/common/img/close.png";
import backSvg from "@/assets/h5/common/svg/back.svg";
import iconMenu from "@/assets/h5/common/svg/icon-menu.svg";
import searchSvg from "@/assets/h5/common/svg/search.svg";
import maintenanceButton from "@/assets/h5/game/img/button-maintenance.png";
import menuItemBg from "@/assets/h5/game/img/menu-item-bg.png";
import { fileUrl } from "@/lib/files";
import { useLockBodyScroll } from "@/lib/hooks";
import { gameListHref, isMaintenance } from "../core/shared";
import type { GameCategory, GameCategoryData, GameSupplier } from "../core/types";
import { useKeywordsInput } from "./list-keywords";
import { useGameQuery } from "./list-query";

const bg = (image: { src: string }) => ({ backgroundImage: `url(${image.src})` });
const CLOSE_IMAGE = bg(closeImage);
const CARD_IMAGE = bg(menuItemBg);
const MAINTENANCE_IMAGE = bg(maintenanceButton);

const CARD = "relative z-2001 flex size-full flex-col justify-around";
const LOGO = "mx-auto flex flex-1 items-center justify-center bg-contain bg-center bg-no-repeat";
const NAME = "flex h-40 flex-1 items-center justify-center text-center fs-33 leading-40 font-extrabold text-[#7181b9]";
const NAME_TEXT_SHADOW =
  "[text-shadow:0_--spacing(1)_--spacing(2)_#fff,0_--spacing(2.0795845985412598)_--spacing(4.1591691970825195)_rgba(0,0,0,0.24),0_--spacing(2.0795845985412598)_--spacing(2.0795845985412598)_rgba(0,0,0,0.22),0_--spacing(2.0795845985412598)_--spacing(4.1591691970825195)_rgba(0,0,0,0.2)]";

/** 菜单里的厂商卡片；维护中的没有底图和文字阴影，logo 缩小变淡，上面再盖一层灰和“维护中”图标 */
function SupplierCard({ item, maintenance = false }: { item: GameSupplier; maintenance?: boolean }) {
  return (
    <div className={maintenance ? CARD : `${CARD} overflow-hidden radius-19 bg-cover bg-center bg-no-repeat`} style={maintenance ? undefined : CARD_IMAGE}>
      <div className={maintenance ? `${LOGO} h-58 w-221 opacity-65` : `${LOGO} h-100 w-240`}>
        <img className="max-h-full max-w-full" src={fileUrl(item.logo)} alt="logo" />
      </div>
      <div className={maintenance ? `${NAME} mt-12` : `${NAME} ${NAME_TEXT_SHADOW}`}>{item.name}</div>
    </div>
  );
}

function MenuOverlay({ categoryId, category, onClose }: { categoryId: GameCategory; category: GameCategoryData; onClose: () => void }) {
  useLockBodyScroll();

  return (
    <div className="fixed inset-0 z-(--z-overlay) bg-[rgba(240,250,255,0.82)] backdrop-blur-[--spacing(4.5)]">
      <div className="mx-auto flex h-full w-660 flex-col items-stretch">
        <div className="mx-25 mt-66 mb-28 flex justify-end">
          <a className="size-60 bg-contain bg-center bg-no-repeat" style={CLOSE_IMAGE} onClick={onClose} aria-label="Đóng" />
        </div>
        <div className="flex-1 overflow-auto [&::-webkit-scrollbar]:hidden">
          <div className="flex flex-wrap pb-80">
            {category.items.map((el) => (
              <div className="p-14" key={el.key}>
                {isMaintenance(el) ? (
                  <div className="relative size-302 after:absolute after:inset-0 after:radius-13 after:bg-[#6F6F6F] after:opacity-65 after:content-['']">
                    <SupplierCard item={el} maintenance />
                    <div className="absolute top-1/2 left-1/2 z-2002 h-63 w-258 -translate-x-1/2 -translate-y-1/2 bg-contain bg-center bg-no-repeat drop-shadow-[0_0_--spacing(7)_rgba(0,0,0,0.34)]" style={MAINTENANCE_IMAGE} />
                  </div>
                ) : (
                  <Link className="relative block size-302 before:absolute before:top-1 before:-right-3 before:-bottom-9 before:left-3 before:radius-19 before:bg-[#c0c0c0] before:shadow-[0_--spacing(4.1591691970825195)_--spacing(8.318338394165039)_0_rgba(15,109,219,0.22)] before:content-['']" href={gameListHref(categoryId, el.key)} onClick={onClose}>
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
      <div className="fixed inset-x-0 top-0 z-5 h-414 bg-[rgba(240,250,255,0.8)] backdrop-blur-[--spacing(5)]">
        <div className="h-318 bg-cover bg-[position:0_100%] bg-no-repeat pt-9" style={{ backgroundImage: currentCategory?.banner ? `url(${currentCategory.banner})` : undefined }}>
          <div className="relative mx-36 flex h-74 items-center justify-between radius-37 bg-[rgba(112,160,253,0.29)]">
            <Link className="ml-5 h-32 w-44 cursor-pointer" href="/games" aria-label="Quay lại">
              <img className="block size-full" src={backSvg.src} alt="" />
            </Link>
            <a className="mr-35 size-46 cursor-pointer" onClick={() => setShowMenu(true)} aria-label="Menu">
              <img className="block size-full" src={iconMenu.src} alt="" />
            </a>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center fs-27 font-bold text-white">{currentSupplier?.name || ""}</div>
          </div>
        </div>

        {/* ::before 画一圈细边框：放大一倍画、再缩小一半，边框比直接画的更细 */}
        <label className="relative mx-42 mt-22 flex h-74 items-center radius-37 before:pointer-events-none before:absolute before:top-[-50%] before:left-[-50%] before:h-[200%] before:w-[200%] before:scale-50 before:radius-74 before:border-[length:--spacing(1)] before:border-[#44baed] before:content-['']">
          <img className="ml-28 size-42" src={searchSvg.src} alt="" />
          <input className="mx-16 flex-1 text-[#44baed] outline-none placeholder:text-[#44baed] [background:none]! [border:none]!" type="text" placeholder="Tìm kiếm..." value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </label>
      </div>
      {showMenu && currentCategory && (
        <MenuOverlay categoryId={category} category={currentCategory} onClose={() => setShowMenu(false)} />
      )}
    </>
  );
}
