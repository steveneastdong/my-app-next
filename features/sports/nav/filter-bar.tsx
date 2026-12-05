"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import filterIcon from "@/assets/h5/sports/img/SportsList/filter.png";
import filterActiveIcon from "@/assets/h5/sports/img/SportsList/filter-active.png";
import searchIcon from "@/assets/h5/sports/img/SportsList/search.png";
import toogleIcon from "@/assets/h5/sports/img/SportsList/toogle.png";
import { useSession } from "@/lib/session";
import { getMatchCount } from "../core/api";
import { PlayType } from "@/domain/sports/constants";
import { useSports } from "../core/store";
import { endOfDay, formatDay, startOfDay } from "@/domain/sports/utils";

type DayCount = { date: string; total: number; perDay: number };

/** 搜索、按联赛 / 时间排序、联赛筛选、全部展开收起；串关和早盘登录后可按日期筛选。对应 h5 FilterBar */
export function FilterBar() {
  const router = useRouter();
  const { isLogin } = useSession();
  const type = useSports((s) => s.query.type);
  const orderBy = useSports((s) => s.query.orderBy);
  const leagueIds = useSports((s) => s.query.leagueIds);
  const sportId = useSports((s) => s.query.sportId);
  const showAll = useSports((s) => s.showAll);
  const leaguesTotal = useSports((s) => s.leaguesTotal);
  const selectType = useSports((s) => s.selectType);
  const setDateRange = useSports((s) => s.setDateRange);
  const setOrderBy = useSports((s) => s.setOrderBy);
  const toggleShowAll = useSports((s) => s.toggleShowAll);
  const setLeagueFilterOpen = useSports((s) => s.setLeagueFilterOpen);

  const withDate = (type === PlayType.Parlay || type === PlayType.Early) && isLogin;
  // 日期选项和选中的日期都按“分类 + 运动”区分，切换后自然回到“全部”（查询条件里的日期由 store 的切换方法清空）
  const daysKey = `${type}-${sportId}`;
  const [picked, setPicked] = useState({ key: daysKey, label: "" });
  const date = picked.key === daysKey ? picked.label : "";

  // 串关、早盘登录后取按天的赛事数量
  const { data: days, isError, isFetching } = useQuery({
    queryKey: ["sports", "match-count", daysKey],
    queryFn: async () => {
      const res = await getMatchCount(sportId);
      // 接口返回业务失败时不显示日期栏（改用 useQuery 之前，同一条件成功过的话会留着旧的日期栏）
      if (res.code !== 0 || !res.data) return null;
      const list: DayCount[] = res.data.dl.map((el) => ({ date: formatDay(el.bt), total: el.c, perDay: el.bt }));
      return { list, other: res.data.o };
    },
    enabled: withDate,
  });
  const showDate = withDate && !!days;
  // 与 h5 一致：取不到（比如登录过期）时回到滚球。
  // 之前成功过的条件重新请求期间 isError 还是上一次失败的结果，要等这一次请求结束再判断，否则一点进来就被弹回滚球
  const failed = isError && !isFetching;
  useEffect(() => {
    if (failed) selectType(PlayType.Live);
  }, [failed, selectType]);

  const isAllSelect = leagueIds.length ? leagueIds.length === leaguesTotal : true;

  if (type === PlayType.Outright) return null;

  const pickDate = (label: string, beginTime: number | null, endTime: number | null) => {
    setPicked({ key: daysKey, label });
    setDateRange(beginTime, endTime);
  };

  return (
    <div className="fliter-bar">
      <div className={showDate ? "fliter-bar-wrap show-date" : "fliter-bar-wrap"}>
        <div className="fliter-bar-content">
          <div className="filter-item">
            <img className="filter-toogle-search" src={searchIcon.src} alt="" onClick={() => router.push("/searchMatch")} />
            <span className="filter-toogle-divider" />
            <span className={`fliter-toogle${orderBy === 1 ? " is-active" : ""}`} onClick={() => setOrderBy(1)}>
              GIẢI ĐẤU
            </span>
            <span className="fliter-toogle-line">/</span>
            <span className={`fliter-toogle right${orderBy === 0 ? " is-active" : ""}`} onClick={() => setOrderBy(0)}>
              THỜI GIAN
            </span>
          </div>

          <div className="filter-item">
            <div className="filter-item-filter" onClick={() => setLeagueFilterOpen(true)}>
              <img className="filter-icon" src={(isAllSelect ? filterIcon : filterActiveIcon).src} alt="" />
              {!isAllSelect && <span className="leagueIds">({leagueIds.length})</span>}
            </div>
            <img className={`toogle-icon ${showAll ? "pickUp" : "expanded"}`} src={toogleIcon.src} alt="" onClick={toggleShowAll} />
          </div>
        </div>

        {showDate && days && (
          <div className="dropdown-wraper-date-container">
            <div className="dropdown-wraper-date">
              <p className={date === "" ? "date-item active" : "date-item"} onClick={() => pickDate("", null, null)}>
                Tất cả
              </p>
              {days.list.map((el) => (
                <p key={el.date} className={el.date === date ? "date-item active" : "date-item"} onClick={() => pickDate(el.date, startOfDay(el.perDay), endOfDay(el.perDay))}>
                  <i className="date">{el.date}</i>
                  <b className="week">({el.total})</b>
                </p>
              ))}
              {days.other?.c > 0 && (
                <p className={date === "Khác" ? "date-item active" : "date-item"} onClick={() => pickDate("Khác", days.other.bt, null)}>
                  <i className="date">Khác</i>
                  <b className="week">({days.other.c})</b>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
