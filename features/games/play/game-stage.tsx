"use client";

import { useLayoutEffect, useState } from "react";
import { QuickIcons } from "./quick-icons";
import { readStage, type Stage } from "./stage-store";
import styles from "./game-stage.module.scss";

/**
 * 全屏游戏容器（/h5），对应 h5 pages/MyH5：iframe 打开游戏地址，或直接渲染厂商返回的启动页。
 *
 * 离开本页时 Next 只是把页面藏起来（Activity），不会卸载，藏起来的 iframe 里游戏还在运行、声音还在放。
 * 所以内容放在 state 里：页面显示时从浏览器存储读入，隐藏时清空，让 iframe 和浮标真正卸载，与 h5 离开即卸载一致
 */
export function GameStage() {
  const [stage, setStage] = useState<Stage | null>(null);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 内容在浏览器存储里，且要跟随页面的显示 / 隐藏
    setStage(readStage());
    return () => setStage(null);
  }, []);

  if (!stage) return <div className={styles.wrapper} />;
  const { url, html } = stage;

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
