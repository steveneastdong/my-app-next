"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getMatchList } from "../core/api";
import { groupByFirstChar, ScrollChar, SearchInput, useLetterIndex } from "../nav/letter-index";
import { queryKey } from "../core/shared";
import { useSports } from "../core/store";
import type { MatchItem } from "@/domain/sports/types";
import styles from "./champion.module.scss";

/** 冠军盘：按首字母分组的赛事列表 + 搜索 + 字母索引，对应 h5 SportsList/components/Champion */
export function Champion() {
  const router = useRouter();
  const query = useSports((s) => s.query);
  const [list, setList] = useState<MatchItem[]>([]);
  const [search, setSearch] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // 只在查询条件的值变化时重新请求
  const key = queryKey(query);
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });
  useEffect(() => {
    let cancelled = false;
    getMatchList({ ...queryRef.current, current: 1, size: 50 })
      .then((res) => {
        if (!cancelled && res.code === 0) setList(res.data?.list ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [key]);

  const groups = useMemo(() => {
    const keyword = search.toLowerCase();
    return groupByFirstChar(
      list.filter((el) => el.nm?.toLowerCase().includes(keyword)),
      (el) => el.firstChar ?? "",
    );
  }, [list, search]);

  const chars = groups.map((g) => g.firstChar);
  // 滚动时高亮当前分组的字母
  const { current: currentChar, highlight } = useLetterIndex(scrollRef, chars, 30);

  /** 点字母跳到该组，跳转后 3 秒内不随滚动改高亮 */
  const pick = (c: string) => {
    const target = document.getElementById(`champion-${c}`);
    if (!target || !scrollRef.current) return;
    highlight(c, 3000);
    scrollRef.current.scrollTop = target.offsetTop - 85;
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
