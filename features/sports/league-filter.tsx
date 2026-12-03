"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import backIcon from "@/assets/h5/sports/svg/lef-back-page.svg";
import searchSvg from "@/assets/h5/sports/svg/search.svg";
import { useSession } from "@/lib/h5/session";
import { getOnSaleLeagues } from "./api";
import { useSports } from "./store";
import type { OnSaleLeague } from "./types";
import styles from "./leagues-filter.module.scss";
import charStyles from "./scroll-char.module.scss";
import searchStyles from "./search-input.module.scss";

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

/** 按首字母分组 */
function groupByFirstChar(items: OnSaleLeague[]) {
  const groups: { firstChar: string; list: OnSaleLeague[] }[] = [];
  for (const el of items) {
    const g = groups.find((x) => x.firstChar === el.firstChar);
    if (g) g.list.push(el);
    else groups.push({ firstChar: el.firstChar, list: [el] });
  }
  return groups;
}

/** 联赛筛选弹窗（右侧滑入），对应 h5 components/LeaguesFilter */
function LeaguesPopup({ items, selected, onChange, onClose }: { items: OnSaleLeague[]; selected: number[]; onChange: (v: number[]) => void; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const [selectedCache, setSelectedCache] = useState<number[]>(() => (selected.length ? selected : items.map((el) => el.leagueId)));
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState("");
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
  const groups = useMemo(() => groupByFirstChar(filterItems), [filterItems]);
  const chars = groups.map((g) => g.firstChar);
  const currentChar = chars.includes(current) ? current : chars[0] ?? "";

  // 列表滚动时高亮当前分组的字母
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const sections = el.querySelectorAll<HTMLElement>("[data-first-char]");
      let hit = "";
      sections.forEach((s) => {
        if (s.offsetTop - el.scrollTop <= 140) hit = s.dataset.firstChar ?? "";
      });
      if (hit) setCurrent(hit);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [groups]);

  // 让最后一组也能滚到顶部（弹窗只在点击后于浏览器里挂载，可以直接读视口高度）
  const [containerHeight] = useState(() => document.documentElement.clientHeight - 100);
  const lastGroup = groups[groups.length - 1];
  const lastHeight = lastGroup ? 34 * lastGroup.list.length : 0;
  const paddingBottom = !lastGroup || lastHeight > containerHeight ? 100 : containerHeight - lastHeight - 50;

  const allIds = filterItems.map((el) => el.leagueId);
  const selectedFinal = selectedCache.filter((id) => allIds.includes(id));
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
                    const isSelected = selectedCache.includes(el.leagueId);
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
                <a className={styles.inverse} onClick={() => setSelectedCache((prev) => filterItems.filter((el) => !prev.includes(el.leagueId)).map((el) => el.leagueId))}>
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

/** 取当前条件下在售的联赛，并在打开筛选时显示弹窗，对应 h5 SportsList/components/LeagueFilter */
export function LeagueFilter() {
  const { isLogin, ready } = useSession();
  const open = useSports((s) => s.leagueFilterOpen);
  const setOpen = useSports((s) => s.setLeagueFilterOpen);
  const setLeaguesTotal = useSports((s) => s.setLeaguesTotal);
  const updateQuery = useSports((s) => s.updateQuery);
  const type = useSports((s) => s.query.type);
  const sportId = useSports((s) => s.query.sportId);
  const beginTime = useSports((s) => s.query.beginTime);
  const endTime = useSports((s) => s.query.endTime);
  const [list, setList] = useState<OnSaleLeague[]>([]);
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    // 等登录态读完，避免登录用户水合时先按未登录请求一次
    if (!ready || (!isLogin && type === 200) || type === 7 || !sportId) return;
    let cancelled = false;
    getOnSaleLeagues({ type, sportId, beginTime, endTime })
      .then((res) => {
        if (cancelled) return;
        const data = !res.code && res.data ? res.data : [];
        setList(data);
        setSelected(data.map((el) => el.leagueId));
        setLeaguesTotal(data.length);
      })
      .catch(() => !cancelled && setList([]));
    return () => {
      cancelled = true;
    };
  }, [ready, type, sportId, isLogin, beginTime, endTime, setLeaguesTotal]);

  if (!open) return null;
  return (
    <LeaguesPopup
      items={list}
      selected={selected}
      onChange={(v) => {
        setSelected(v);
        updateQuery({ leagueIds: v });
      }}
      onClose={() => setOpen(false)}
    />
  );
}
