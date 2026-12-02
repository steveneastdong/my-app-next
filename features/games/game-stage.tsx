"use client";

import { useSyncExternalStore } from "react";
import { GAME_HTML_KEY, GAME_URL_KEY } from "./use-game-entry";
import { QuickIcons } from "./quick-icons";
import styles from "./game-stage.module.scss";

type Stage = { url: string | null; html: string | null };

let cached: Stage | null = null;
const readStage = (): Stage => {
  const url = localStorage.getItem(GAME_URL_KEY);
  const html = sessionStorage.getItem(GAME_HTML_KEY);
  if (!cached || cached.url !== url || cached.html !== html) cached = { url, html };
  return cached;
};
const SERVER_STAGE: Stage = { url: null, html: null };
const noopSubscribe = () => () => {};

/** 全屏游戏容器（/h5），对应 h5 pages/MyH5：iframe 打开游戏地址，或直接渲染厂商返回的启动页 */
export function GameStage() {
  const { url, html } = useSyncExternalStore(noopSubscribe, readStage, () => SERVER_STAGE);

  return (
    <div className={styles.wrapper}>
      {html ? (
        <iframe className={styles.mainBody} srcDoc={html} title="game" />
      ) : url ? (
        <iframe className={styles.mainBody} src={url.replace("http:", "https:")} title="game" allow="autoplay; fullscreen; clipboard-write; encrypted-media" />
      ) : null}
      <QuickIcons />
    </div>
  );
}
