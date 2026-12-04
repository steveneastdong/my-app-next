"use client";

import { useRef } from "react";
import { fileUrl } from "@/lib/h5/files";
import { getGamePage } from "../core/api";
import { ListHeader } from "./list-header";
import { useSearchTerm } from "./list-keywords";
import { useGameQuery } from "./list-query";
import { Pinned } from "./pinned";
import type { Page } from "../core/shared";
import type { GameItem } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import { usePagedList } from "@/lib/h5/use-paged-list";
import styles from "./game-list.module.scss";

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
    <div className={styles.wrapper}>
      <ListHeader />
      <Pinned initialList={initialHot} />
      <div className={styles.list}>
        {list.map((el) => (
          <div key={el.gameCode} className={styles.item} onClick={() => void enterGame({ item: el, parent: currentSupplier })}>
            <div>
              <div className={styles.thumb}>
                <img src={fileUrl(el.imgUrl)} alt="" loading="lazy" />
              </div>
              <div className={styles.name}>{el.vnName || el.enName}</div>
            </div>
          </div>
        ))}
      </div>
      {empty && <div className={styles.status}>Không tìm thấy trò chơi phù hợp</div>}
      {error && (
        <div className={styles.status}>
          <span>Tải dữ liệu thất bại</span>
          <button type="button" onClick={retry}>
            Thử lại
          </button>
        </div>
      )}
      <div ref={sentinel} className={styles.sentinel} />
    </div>
  );
}
