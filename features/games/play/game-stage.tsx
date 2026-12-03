"use client";

import { useHydrated } from "@/lib/h5/hooks";
import { QuickIcons } from "./quick-icons";
import { EMPTY_STAGE, readStage } from "./stage-store";
import styles from "./game-stage.module.scss";

/** 全屏游戏容器（/h5），对应 h5 pages/MyH5：iframe 打开游戏地址，或直接渲染厂商返回的启动页 */
export function GameStage() {
  // 内容存在浏览器存储里，服务端渲染和水合时先按空的渲染
  const { url, html } = useHydrated() ? readStage() : EMPTY_STAGE;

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
