"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import backIcon from "@/assets/h5/sports/svg/lef-back-page.svg";
import { useSession } from "@/lib/session";
import { getOnSaleLeagues } from "../core/api";
import { PlayType } from "@/domain/sports/constants";
import { groupByFirstChar, ScrollChar, SearchInput, useLetterIndex } from "./letter-index";
import { useSports } from "../core/store";
import type { OnSaleLeague } from "@/domain/sports/types";
import styles from "./leagues-filter.module.scss";

/** 联赛筛选弹窗（右侧滑入），对应 h5 components/LeaguesFilter */
function LeaguesPopup({ items, selected, onChange, onClose }: { items: OnSaleLeague[]; selected: number[]; onChange: (v: number[]) => void; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const [selectedCache, setSelectedCache] = useState<number[]>(() => (selected.length ? selected : items.map((el) => el.leagueId)));
  const [visible, setVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 打开时从右侧滑入
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 0);
    return () => clearTimeout(t);
  }, []);

  const close = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  const keyword = search.toLowerCase();
  const filterItems = useMemo(() => (keyword ? items.filter((el) => el.leagueName?.toLowerCase().includes(keyword)) : items), [items, keyword]);
  const groups = useMemo(() => groupByFirstChar(filterItems, (el) => el.firstChar), [filterItems]);
  const chars = groups.map((g) => g.firstChar);
  // 列表滚动时高亮当前分组的字母
  const { current: currentChar } = useLetterIndex(scrollRef, chars, 140);

  // 让最后一组也能滚到顶部（弹窗只在点击后于浏览器里挂载，可以直接读视口高度）
  const [containerHeight] = useState(() => document.documentElement.clientHeight - 100);
  const lastGroup = groups[groups.length - 1];
  const lastHeight = lastGroup ? 34 * lastGroup.list.length : 0;
  const paddingBottom = !lastGroup || lastHeight > containerHeight ? 100 : containerHeight - lastHeight - 50;

  const selectedSet = useMemo(() => new Set(selectedCache), [selectedCache]);
  const visibleIds = useMemo(() => new Set(filterItems.map((el) => el.leagueId)), [filterItems]);
  const selectedFinal = selectedCache.filter((id) => visibleIds.has(id));
  const isAllChecked = selectedFinal.length === filterItems.length;

  return (
    <div className={styles.popup}>
      <div className={styles.mask} style={{ opacity: visible ? 1 : 0 }} onClick={close} />
      <div className={styles.body}>
        <div className={`${styles.wrapper} ${visible ? "" : styles.wrapperHidden}`}>
          <div className={styles.header}>
            <a className={styles.backwards} onClick={close}>
              <img src={backIcon.src} alt="" />
            </a>
            <div className={styles.title}>GIẢI ĐẤU</div>
          </div>
          <div className={styles.filter}>
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                // 与 h5 一致：输入搜索词时清空已选
                if (v) setSelectedCache([]);
              }}
              placeholder="Tìm kiếm..."
            />
          </div>
          <div className={styles.content} style={{ paddingBottom }} ref={scrollRef}>
            {groups.map((group) => (
              <div className={styles.section} key={group.firstChar}>
                <div className={styles.caption} id={`league-${group.firstChar}`} data-first-char={group.firstChar}>
                  {group.firstChar}
                </div>
                <div className={styles.list}>
                  {group.list.map((el) => {
                    const isSelected = selectedSet.has(el.leagueId);
                    return (
                      <a
                        key={el.leagueId}
                        className={`${styles.item} ${isSelected ? styles.checkedItem : ""}`}
                        onClick={() => setSelectedCache((prev) => (isSelected ? prev.filter((id) => id !== el.leagueId) : [...prev, el.leagueId]))}
                      >
                        <div className={styles.checkbox} />
                        <div className={styles.label}>{el.leagueName}</div>
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.operator}>
            <div className={styles.options}>
              <div className={styles.main}>
                <a className={`${styles.checkAll} ${isAllChecked ? styles.checked : ""}`} onClick={() => setSelectedCache(filterItems.map((el) => el.leagueId))}>
                  <span className={styles.checkbox} />
                  <span className={styles.label}>Chọn tất cả</span>
                </a>
                <span className={styles.split} />
                <a className={styles.inverse} onClick={() => setSelectedCache(filterItems.filter((el) => !selectedSet.has(el.leagueId)).map((el) => el.leagueId))}>
                  Chọn ngược lại
                </a>
              </div>
              <div className={`${styles.sub} ${selectedFinal.length ? styles.active : ""}`}>
                Đã chọn {selectedFinal.length}/{items.length}
              </div>
            </div>
            <div className={styles.confirm}>
              <a
                className={selectedFinal.length ? "" : styles.disabled}
                onClick={() => {
                  if (!selectedFinal.length) return;
                  onChange(selectedFinal);
                  close();
                }}
              >
                Xác nhận
              </a>
            </div>
          </div>
          <ScrollChar
            chars={chars}
            current={currentChar}
            onPick={(c) => document.getElementById(`league-${c}`)?.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" })}
          />
        </div>
      </div>
    </div>
  );
}

const NO_LEAGUES: OnSaleLeague[] = [];

/** 取当前条件下在售的联赛，并在打开筛选时显示弹窗，对应 h5 SportsList/components/LeagueFilter */
export function LeagueFilter() {
  const { isLogin, ready } = useSession();
  const open = useSports((s) => s.leagueFilterOpen);
  const setOpen = useSports((s) => s.setLeagueFilterOpen);
  const setLeaguesTotal = useSports((s) => s.setLeaguesTotal);
  const setLeagueIds = useSports((s) => s.setLeagueIds);
  const type = useSports((s) => s.query.type);
  const sportId = useSports((s) => s.query.sportId);
  const beginTime = useSports((s) => s.query.beginTime);
  const endTime = useSports((s) => s.query.endTime);
  // 已选联赛只存在 store 里（为空表示全部），弹窗打开时据此初始化
  const leagueIds = useSports((s) => s.query.leagueIds);
  // 等登录态读完，避免登录用户水合时先按未登录请求一次
  const skip = !ready || (!isLogin && type === PlayType.Favorite) || type === PlayType.Outright || !sportId;
  const { data, isError } = useQuery({
    queryKey: ["sports", "on-sale-leagues", type, sportId, beginTime, endTime, isLogin],
    queryFn: skip
      ? skipToken
      : () =>
          getOnSaleLeagues({ type, sportId, beginTime, endTime }).then((res): OnSaleLeague[] => (!res.code && res.data ? res.data : [])),
  });
  // 请求失败时弹窗里按没有联赛显示，联赛总数保持上一次的值
  const list = isError ? NO_LEAGUES : (data ?? NO_LEAGUES);
  useEffect(() => {
    if (data) setLeaguesTotal(data.length);
  }, [data, setLeaguesTotal]);

  if (!open) return null;
  return (
    <LeaguesPopup
      items={list}
      selected={leagueIds}
      onChange={setLeagueIds}
      onClose={() => setOpen(false)}
    />
  );
}
