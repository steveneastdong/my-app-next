"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { getMatchList } from "../core/api";
import { groupByFirstChar, ScrollChar, SearchInput, useLetterIndex } from "../nav/letter-index";
import { queryKey } from "../core/shared";
import { useSports } from "../core/store";
import type { MatchItem } from "@/domain/sports/types";
import styles from "./champion.module.scss";

const NO_MATCHES: MatchItem[] = [];

/** 冠军盘：按首字母分组的赛事列表 + 搜索 + 字母索引，对应 h5 SportsList/components/Champion */
export function Champion() {
  const router = useRouter();
  const query = useSports((s) => s.query);
  const [search, setSearch] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // 只在查询条件的值变化时重新请求；新条件的结果回来之前继续显示上一次的列表。
  // 新条件请求失败时显示空列表（改用 useQuery 之前会一直显示上一个条件的列表，那是别的条件的数据）
  const { data: list = NO_MATCHES } = useQuery({
    queryKey: ["sports", "champion", queryKey(query)],
    queryFn: async ({ signal }) => {
      const res = await getMatchList({ ...query, current: 1, size: 50 }, signal);
      // 接口返回业务失败时抛出，保留这个条件上一次的列表
      if (res.code !== 0) throw new Error(`冠军盘列表接口返回 code ${res.code}`);
      return res.data?.list ?? [];
    },
    placeholderData: keepPreviousData,
  });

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
