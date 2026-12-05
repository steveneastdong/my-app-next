"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import backNav from "@/assets/h5/game/img/back_nav.png";
import bigBox from "@/assets/h5/game/img/big-box-icon.png";
import goDeposit from "@/assets/h5/game/img/go_deposit.png";
import { getStagePlatform } from "./stage-store";

/** 图标边长（真实像素，不随屏幕宽度缩放），与下面类名里的 33px 一致 */
const SIZE = 33;
/** 收起时露出一半 */
const PEEK = 16;
/** 指针移动超过这个距离才算拖动，否则算点击（手指按下时总会有一点抖动） */
const DRAG_THRESHOLD = 4;

const ICON = "block size-[33px] cursor-pointer";

/** 浮标上能点的三个图标 */
type Action = "expand" | "deposit" | "back";

/**
 * 游戏中的可拖动浮标：点击展开“充值 / 返回”，5 秒后自动收起并贴边半隐藏。
 * 对应 h5 components/QuickEntryIcons/gameQuickIcons + common/gameDrag（原实现基于 rxjs 触摸事件）。
 */
export function QuickIcons() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number; startX: number; startY: number; moved: boolean; action: Action | undefined } | null>(null);
  const side = useRef<"left" | "right">("left");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [expanded, setExpanded] = useState(false);

  const place = (left: number, bottom?: number) => {
    const el = box.current;
    if (!el) return;
    el.style.left = `${left}px`;
    if (bottom !== undefined) el.style.bottom = `${bottom}px`;
  };
  const edgeLeft = (hidden: boolean) =>
    side.current === "left" ? (hidden ? -PEEK : 0) : document.documentElement.clientWidth - SIZE + (hidden ? PEEK : 1);

  const scheduleHide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setExpanded(false);
      place(edgeLeft(true));
    }, 5000);
  };

  useEffect(() => {
    // 初始位置：左侧、屏幕高度 3/4 处，半隐藏
    place(-PEEK, window.innerHeight * 0.75 - 15);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const rect = box.current!.getBoundingClientRect();
    const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action as Action | undefined;
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, startX: e.clientX, startY: e.clientY, moved: false, action };
    box.current!.style.transition = "none";
    box.current!.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const el = box.current!;
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    const left = Math.min(Math.max(e.clientX - d.dx, 0), w - el.offsetWidth - 7);
    const bottom = Math.min(Math.max(h - el.offsetHeight - (e.clientY - d.dy), 0), h - el.offsetHeight - 7);
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_THRESHOLD) d.moved = true;
    if (d.moved) place(left, bottom);
  };

  const actions: Record<Action, () => void> = {
    expand: () => {
      if (expanded) return;
      setExpanded(true);
      place(edgeLeft(false));
      scheduleHide();
    },
    deposit: () => router.push("/deposit"),
    back: () => {
      if (getStagePlatform() === "PTSS") router.push("/games");
      else router.back();
    },
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    const el = box.current!;
    el.style.transition = "";
    if (!d) return;
    if (!d.moved) {
      // 没有拖动就是点击。指针按下时已被外层捕获，浏览器会把 click 派发给外层而不是按下的图标，
      // 所以不用图标自己的 onClick，而是在这里按“按下时点的是哪个图标”执行
      if (e.type === "pointerup" && d.action) actions[d.action]();
      return;
    }
    // 松手后吸附到最近的一侧，5 秒后半隐藏
    side.current = el.offsetLeft + SIZE / 2 < document.documentElement.clientWidth / 2 ? "left" : "right";
    place(edgeLeft(false));
    scheduleHide();
  };

  return (
    <div
      ref={box}
      className="fixed left-0 z-(--z-game-icons) inline-flex touch-none items-end select-none [transition:left_0.3s_ease-out,bottom_0.3s_ease-out]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="relative h-[93px] w-[33px]">
        <div
          className={`absolute bottom-[14px] left-0 cursor-pointer [transition:transform_0.4s_ease-in-out,opacity_0.3s_ease-in-out] ${expanded ? "pointer-events-none z-2 opacity-0 [transform:scale(0.2)]" : "z-3 opacity-100 [transform:scale(1)]"}`}
          data-action="expand"
        >
          <img className={ICON} src={bigBox.src} alt="menu" draggable={false} />
        </div>
        <div className={`absolute bottom-0 left-0 flex h-[96px] w-[33px] flex-col items-center justify-center gap-[10px] overflow-hidden ${expanded ? "pointer-events-auto z-3 opacity-100" : "pointer-events-none -z-2 opacity-0"}`}>
          <img className={ICON} src={goDeposit.src} alt="deposit" draggable={false} data-action="deposit" />
          <img className={ICON} src={backNav.src} alt="back" draggable={false} data-action="back" />
        </div>
      </div>
    </div>
  );
}
