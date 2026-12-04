"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import searchSvg from "@/assets/h5/sports/svg/search.svg";
import charStyles from "./scroll-char.module.scss";
import searchStyles from "./search-input.module.scss";

/** 按首字母分组的列表（冠军盘、联赛筛选共用） */

/** 按首字母分组，保持原有顺序 */
export function groupByFirstChar<T>(items: T[], firstChar: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const el of items) {
    const c = firstChar(el);
    const g = groups.get(c);
    if (g) g.push(el);
    else groups.set(c, [el]);
  }
  return [...groups].map(([char, list]) => ({ firstChar: char, list }));
}

/**
 * 滚动时高亮当前分组的字母：分组标题需带 data-first-char，
 * 标题距滚动区顶部不超过 offset 时算进入该组。highlight 用于点字母跳转后先锁定高亮一段时间
 */
export function useLetterIndex(scrollRef: RefObject<HTMLElement | null>, chars: string[], offset: number) {
  const [current, setCurrent] = useState("");
  const locked = useRef(false);
  const charsKey = chars.join();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // 读取分组标题位置会触发布局计算，一帧内的多次滚动事件只处理一次
    let frame = 0;
    const update = () => {
      frame = 0;
      if (locked.current) return;
      let hit = "";
      el.querySelectorAll<HTMLElement>("[data-first-char]").forEach((s) => {
        if (s.offsetTop - el.scrollTop <= offset) hit = s.dataset.firstChar ?? "";
      });
      if (hit) setCurrent(hit);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [scrollRef, charsKey, offset]);

  const highlight = (c: string, lockMs = 0) => {
    setCurrent(c);
    if (!lockMs) return;
    locked.current = true;
    setTimeout(() => (locked.current = false), lockMs);
  };

  return { current: chars.includes(current) ? current : (chars[0] ?? ""), highlight };
}

/** 圆角搜索框，对应 h5 components/SearchInput */
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className={searchStyles.searchInput}>
      <div className={searchStyles.icon}>
        <img src={searchSvg.src} alt="" style={{ width: "100%", height: "100%" }} />
      </div>
      <div className={searchStyles.searchInputValue}>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      </div>
    </div>
  );
}

/** 右侧字母索引，对应 h5 components/SrcollChar */
export function ScrollChar({ chars, current, onPick }: { chars: string[]; current: string; onPick: (c: string) => void }) {
  return (
    <div className={charStyles.barSidebar}>
      {chars.map((c) => (
        <span key={c} data-index={c} className={`${charStyles.charItem} ${current === c ? charStyles.charItemActive : ""}`} onClick={() => onPick(c)}>
          {c}
        </span>
      ))}
    </div>
  );
}
