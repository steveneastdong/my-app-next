"use client";

import { useRef } from "react";
import { fileUrl } from "@/lib/files";
import { getGamePage } from "../core/api";
import { ListHeader } from "./list-header";
import { useSearchTerm } from "./list-keywords";
import { useGameQuery } from "./list-query";
import { Pinned } from "./pinned";
import type { Page } from "../core/shared";
import type { GameItem } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import { usePagedList } from "@/lib/use-paged-list";

const STATUS = "flex items-center justify-center gap-16 px-20 py-60 fs-26 text-[#7181b9]";

export function GameList({ initial, initialHot }: { initial: Page<GameItem> | null; initialHot: GameItem[] | null }) {
  const { gameType, platform, currentSupplier } = useGameQuery();
  const { enterGame } = useGameEntry();
  const sentinel = useRef<HTMLDivElement>(null);

  // 防抖后的搜索词：打字过程中列表不会重新渲染
  const vnName = useSearchTerm();
  const { list, error, empty, retry } = usePagedList({
    key: `${gameType}/${platform}|${vnName}`,
    seed: initial && { key: `${gameType}/${platform}|`, page: initial },
    fetchPage: (page, signal) => getGamePage({ gameType, platform, page, vnName: vnName || undefined }, signal),
    sentinel,
  });

  return (
    <div className="min-h-full bg-bg-chung pt-414 pb-190">
      <ListHeader />
      <Pinned initialList={initialHot} />
      <div className="mx-21 mt-55 flex flex-wrap">
        {list.map((el) => (
          <div key={el.gameCode} className="w-[33.33%] max-w-250 cursor-pointer p-7 [contain-intrinsic-size:auto_--spacing(289)] [content-visibility:auto]" onClick={() => void enterGame({ item: el, parent: currentSupplier })}>
            <div className="flex h-275 flex-col items-center radius-15 bg-white pt-11">
              <div className="size-196 overflow-hidden radius-16 bg-cover bg-no-repeat">
                <img className="h-full" src={fileUrl(el.imgUrl)} alt="" loading="lazy" />
              </div>
              <div className="mx-25 flex flex-1 items-center text-center fs-15 leading-[1.2] font-bold text-primary">{el.vnName || el.enName}</div>
            </div>
          </div>
        ))}
      </div>
      {empty && <div className={STATUS}>Không tìm thấy trò chơi phù hợp</div>}
      {error && (
        <div className={STATUS}>
          <span>Tải dữ liệu thất bại</span>
          <button type="button" className="cursor-pointer radius-30 border-none bg-primary px-28 py-8 fs-26 text-white" onClick={retry}>
            Thử lại
          </button>
        </div>
      )}
      <div ref={sentinel} className="h-[1px]" />
    </div>
  );
}
