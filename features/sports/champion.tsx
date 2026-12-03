"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getMatchList } from "./api";
import { ScrollChar, SearchInput } from "./league-filter";
import { useSports } from "./store";
import type { MatchItem } from "./types";
import styles from "./champion.module.scss";

/** 冠军盘：按首字母分组的赛事列表 + 搜索 + 字母索引，对应 h5 SportsList/components/Champion */
export function Champion() {
  const router = useRouter();
  const query = useSports((s) => s.query);
  const [list, setList] = useState<MatchItem[]>([]);
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lockScroll = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getMatchList({ ...query, current: 1, size: 50 })
      .then((res) => {
        if (!cancelled && res.code === 0) setList(res.data?.list ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [query]);

  const groups = useMemo(() => {
    const keyword = search.toLowerCase();
    const result: { firstChar: string; list: MatchItem[] }[] = [];
    for (const el of list) {
      if (!el.nm?.toLowerCase().includes(keyword)) continue;
      const g = result.find((x) => x.firstChar === el.firstChar);
      if (g) g.list.push(el);
      else result.push({ firstChar: el.firstChar ?? "", list: [el] });
    }
    return result;
  }, [list, search]);

  const chars = groups.map((g) => g.firstChar);
  const currentChar = chars.includes(current) ? current : chars[0] ?? "";

  // 滚动时高亮当前分组的字母
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      if (lockScroll.current) return;
      let hit = "";
      el.querySelectorAll<HTMLElement>("[data-first-char]").forEach((s) => {
        if (s.offsetTop - el.scrollTop <= 30) hit = s.dataset.firstChar ?? "";
      });
      if (hit) setCurrent(hit);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [groups]);

  const pick = (c: string) => {
    const target = document.getElementById(`champion-${c}`);
    if (!target || !scrollRef.current) return;
    setCurrent(c);
    lockScroll.current = true;
    scrollRef.current.scrollTop = target.offsetTop - 85;
    setTimeout(() => (lockScroll.current = false), 3000);
  };

  return (
    <div className={styles.championWrap}>
      <div className={styles.championFilter}>
        <div className={styles.filterInput}>
          <SearchInput value={search} onChange={setSearch} placeholder="Tất cả các giải đấu" />
        </div>
        <div className={styles.filterList} ref={scrollRef}>
          {groups.map((group) => (
            <div key={group.firstChar} className={styles.filterItem}>
              <div className={styles.firstCharGroup} id={`champion-${group.firstChar}`} data-first-char={group.firstChar}>
                {group.firstChar}
              </div>
              <div className={styles.leagueList}>
                {group.list.map((el) => (
                  <div key={el.id} className={styles.leagueItem} onClick={() => router.push(`/sport-detail/${el.id}?type=${query.type}`)}>
                    <span>{el.nm}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <ScrollChar chars={chars} current={currentChar} onPick={pick} />
      </div>
    </div>
  );
}
