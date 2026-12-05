"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import fireSvg from "@/assets/h5/common/svg/fire.svg";
import buttonCloseSvg from "@/assets/h5/sports/svg/button-close.svg";
import floatExitSvg from "@/assets/h5/sports/svg/float-exit.svg";
import iconFloatWindowSvg from "@/assets/h5/sports/svg/icon-float-window.svg";
import { MatchStatus } from "../core/constants";
import { useDetail } from "../core/context";
import styles from "./match-info.module.scss";

export type IframeState = { url: string; type: "animation" | "video" };

/** 赛前引导视频：视频文件直接播放，否则按 Cloudflare Stream 的视频 id 嵌入，对应 h5 components/AutoPlayVideo */
function GuideVideo({ source }: { source: string | null }) {
  if (!source) return null;
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)(\?.*)?$/.test(source.toLowerCase())) {
    return (
      <video
        autoPlay
        loop
        controls
        controlsList="nodownload noremoteplayback noplaybackrate"
        muted
        disablePictureInPicture
        playsInline
        style={{ width: "100%", height: "100%" }}
      >
        <source src={source} type="video/mp4" />
      </video>
    );
  }
  return (
    <iframe
      src={`https://iframe.cloudflarestream.com/${source}?muted=true&preload=metadata&loop=true&autoplay=true`}
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
      allowFullScreen
    />
  );
}

/** 观看人数：9000～11000 之间每分钟随机变化，显示为 10.2k，对应 h5 hooks/useRandomData */
function useFireCount() {
  const [value, setValue] = useState(10000);
  useEffect(() => {
    const random = () => setValue(Math.floor(Math.random() * 2001) + 9000);
    const first = setTimeout(random, 0);
    const timer = setInterval(random, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return value > 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

/** 比分区位置上的视频 / 动画播放器 */
export function InlinePlayer({ url, type, onClose, onFloat }: IframeState & { onClose: () => void; onFloat: () => void }) {
  const { data, liveGuideVideo } = useDetail();
  const fireCount = useFireCount();

  if (type === "video" && data.ms === MatchStatus.NotStarted) {
    return (
      <div className={`${styles.iframeContainer} ${styles.iframeAutoPlayVideo}`}>
        <GuideVideo source={liveGuideVideo} />
        <div className={styles.toolbar}>
          <a className={styles.item} onClick={onClose}>
            <img src={buttonCloseSvg.src} alt="" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.iframeContainer}>
      <iframe allowFullScreen allow="autoplay" src={url} />
      <div className={styles.toolbar}>
        <a className={styles.item} onClick={onClose}>
          <img src={buttonCloseSvg.src} alt="" />
        </a>
        <a className={styles.item} onClick={onFloat}>
          <img src={iconFloatWindowSvg.src} alt="" />
        </a>
      </div>
      {type === "video" && (
        <div className={styles.viewerCount}>
          <img className={styles.fireSvg} src={fireSvg.src} alt="" />
          <span className={styles.count}>{fireCount}</span>
        </div>
      )}
    </div>
  );
}

/** 小窗播放：按住顶部“Kéo cửa sổ”拖动，限制在屏幕内，对应 h5 用 react-draggable 实现的 _IframeFloat */
export function FloatPlayer({ url, onClose, onExit }: IframeState & { onClose: () => void; onExit: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ startX: number; startY: number; base: { x: number; y: number }; rect: DOMRect } | null>(null);

  const onPointerDown = (e: ReactPointerEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    drag.current = { startX: e.clientX, startY: e.clientY, base: offset, rect };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
    const dx = clamp(e.clientX - d.startX, -d.rect.left, window.innerWidth - d.rect.right);
    const dy = clamp(e.clientY - d.startY, -d.rect.top, window.innerHeight - d.rect.bottom);
    setOffset({ x: d.base.x + dx, y: d.base.y + dy });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div ref={boxRef} className={`${styles.iframeContainer} ${styles.floatWindow}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
      <div className={styles.handle} style={{ touchAction: "none" }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        Kéo cửa sổ
      </div>
      <iframe allowFullScreen allow="autoplay" src={url} />
      <a className={`${styles.item} ${styles.close}`} onClick={onClose}>
        <img src={buttonCloseSvg.src} alt="" />
      </a>
      <div className={styles.back}>
        <a className={styles.item} onClick={onExit}>
          <img src={floatExitSvg.src} alt="" />
        </a>
      </div>
    </div>
  );
}
