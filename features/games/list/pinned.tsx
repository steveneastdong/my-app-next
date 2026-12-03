"use client";

import { fileUrl } from "@/lib/h5/files";
import { useFallbackData } from "@/lib/h5/hooks";
import { getHotGames } from "../core/api";
import { useGameQuery } from "./list-query";
import type { GameItem } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";
import styles from "./pinned.module.scss";

/**
 * 列表页顶部的“今日热门”前两名，对应 h5 pages/game/List/components/Pinned。
 * initialList 来自服务端；为 null（服务端取数失败）时在浏览器里再请求。
 */
export function Pinned({ initialList }: { initialList: GameItem[] | null }) {
  const { gameType } = useGameQuery();
  const { enterGame } = useGameEntry();
  const list = useFallbackData(initialList, gameType, (key, signal) => getHotGames(key, signal)) ?? [];

  return (
    <div className={styles.pinned}>
      <div>
        <div className={styles.caption}>
          <div>GAME HOT HÔM NAY</div>
        </div>

        {list.slice(0, 2).map((el, i) => (
          <div key={el.gameCode ?? i} className={`${styles.item} ${i === 0 ? styles.item1 : styles.item2}`}>
            <div className={styles.inner}>
              <img className={styles.thumb} src={fileUrl(el.imgUrl)} alt="" />
              <div className={styles.col2}>
                <div className={styles.name}>{el.vnName}</div>
                {/* h5 此处进入失败不提示，保持一致 */}
                <a className={styles.button} onClick={() => void enterGame({ item: el }, { alert: false })}>
                  CHƠI NGAY
                </a>
              </div>
              <div className={styles.rank} />
            </div>
            <div className={styles.topBorder} />
            <div className={styles.bottomBorder} />
          </div>
        ))}
      </div>
    </div>
  );
}
