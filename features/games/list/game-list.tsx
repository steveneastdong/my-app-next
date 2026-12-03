"use client";

import { useRef } from "react";
import { fileUrl } from "@/lib/h5/files";
import { getGamePage } from "../core/api";
import { ListHeader } from "./list-header";
import { useListKeywords } from "./list-keywords";
import { useGameQuery } from "./list-query";
import { Pinned } from "./pinned";
import type { Page } from "../core/shared";
import type { GameItem } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import { usePagedList } from "./use-paged-list";
import styles from "./game-list.module.scss";

/**
 * 某厂商的游戏列表：搜索 + 滚动加载，对应 h5 pages/game/List。
 * initial 是服务端取好的第一页（无搜索词），首屏直接渲染；搜索和后续分页在浏览器里请求。
 */
export function GameList({ initial, initialHot }: { initial: Page<GameItem> | null; initialHot: GameItem[] | null }) {
  const { gameType, platform, currentSupplier } = useGameQuery();
  const { keywords, setKeywords } = useListKeywords();
  const { enterGame } = useGameEntry();
  const sentinel = useRef<HTMLDivElement>(null);

  const vnName = keywords.trim();
  const { list } = usePagedList({
    key: `${gameType}/${platform}|${vnName}`,
    seed: initial && { key: `${gameType}/${platform}|`, page: initial },
    fetchPage: (page, signal) => getGamePage({ gameType, platform, page, vnName: vnName || undefined }, signal),
    sentinel,
  });

  return (
    <div className={styles.wrapper}>
      <ListHeader keywords={keywords} onKeywordsChange={setKeywords} />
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
      <div ref={sentinel} className={styles.sentinel} />
    </div>
  );
}
