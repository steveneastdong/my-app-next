"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import backLeft from "@/assets/h5/sports/img/back-left.png";
import sportTypeSwitch from "@/assets/h5/sports/img/SportsList/sportTypeSwitch.png";
import { ALL_SPORTS, EMPTY_SUBSCRIBE_PNG, ESPORTS_ORDER, PlayType, SPORTS_ORDER, STAT_TABS, sportImg, sportImgLarge, VIRTUAL_SPORTS_ORDER, type StatTab } from "./constants";
import { useSports } from "./store";
import type { SportCount } from "./types";
import { sportName } from "./utils";

type NavTab = StatTab & { total: number; ssl: SportCount[] };
type SportEntry = { sid: number; c: number; mt?: number; img?: string; imgSmall?: string; children: SportEntry[] };
type AllSportEntry = { sid: number; img?: string; imgSmall?: string; isActive: boolean; children: AllSportEntry[] };

/** 把容器横向滚动到让第 index 个子元素居中，对应 h5 里 react-spring 的 animate */
function scrollChildToCenter(container: HTMLElement | null, index: number, smooth = true) {
  const child = container?.children.item(index) as HTMLElement | null;
  if (!container || !child) return;
  const max = container.scrollWidth - container.offsetWidth;
  const left = Math.min(Math.max(child.offsetLeft - (container.offsetWidth - child.offsetWidth) / 2, 0), max);
  container.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
}

function useSportName() {
  const sports = useSports((s) => s.language?.sports);
  return (sid?: number | null) => sportName(sports, sid);
}

/** 某个大分类下的运动横向列表 + “所有运动”弹窗，对应 h5 NavBar 的 RenderContent */
function TabContent({ item }: { item: NavTab }) {
  const sportId = useSports((s) => s.query.sportId);
  const type = useSports((s) => s.query.type);
  const updateQuery = useSports((s) => s.updateQuery);
  const getSportName = useSportName();
  const [showFilter, setShowFilter] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [secondSeries, setSecondSeries] = useState<AllSportEntry[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  // 横向列表：常规体育按固定顺序，虚拟体育、电竞各自合并成一项
  const sslList = useMemo(() => {
    const active = item.ssl
      .filter((el) => el.c > 0 || (el.mt ?? 0) > 0)
      .map((el): SportEntry => ({ ...el, img: sportImgLarge(el.sid) || sportImgLarge(1), imgSmall: sportImg(el.sid) || sportImgLarge(1), children: [] }));
    const pick = (order: number[]) => order.map((sid) => active.find((el) => el.sid === sid)).filter((el): el is SportEntry => !!el);
    let list = pick(SPORTS_ORDER);
    const group = (children: SportEntry[], order: number[], groupSid: number) => {
      if (children.length === 0) return;
      if (sportId != null && order.includes(sportId)) {
        const found = children.find((el) => el.sid === sportId);
        if (found) list = list.concat(found);
      } else {
        list = list.concat({ sid: groupSid, c: children.reduce((t, el) => t + el.c, 0), img: sportImgLarge(groupSid), imgSmall: sportImg(groupSid), children });
      }
    };
    group(pick(VIRTUAL_SPORTS_ORDER), VIRTUAL_SPORTS_ORDER, 10000);
    group(pick(ESPORTS_ORDER), ESPORTS_ORDER, 10001);
    return list;
  }, [item.ssl, sportId]);

  // “所有运动”弹窗：有赛事的可点，没有的置灰
  const allList = useMemo(() => {
    const activeSids = new Set(item.ssl.filter((el) => el.c > 0 || (el.mt ?? 0) > 0).map((el) => el.sid));
    return ALL_SPORTS.map((sid): AllSportEntry => ({ sid, img: sportImgLarge(sid), imgSmall: sportImg(sid), isActive: activeSids.has(sid), children: [] }));
  }, [item.ssl]);

  const activeIndex = sslList.findIndex((el) => el.sid === sportId);
  useEffect(() => {
    scrollChildToCenter(listRef.current, activeIndex);
  }, [activeIndex]);

  const selectSport = (sid: number) => updateQuery({ sportId: sid, leagueIds: [], sportIds: [] });

  if (sslList.length === 0 && type === PlayType.Favorite) {
    return (
      <div className="tab-content-wrap">
        <div className="empty-subcrible">
          <div className="empty-subcrible-content">
            <img src={EMPTY_SUBSCRIBE_PNG} alt="" />
            <span>Chưa có trận đấu yêu thích nào </span>
          </div>
        </div>
      </div>
    );
  }

  const renderSportItems = (withCountFallback: boolean) =>
    sslList.map((el) => {
      const isActive = sportId === el.sid;
      return (
        <div key={el.sid} className={`sport-item${isActive ? " active" : ""}`} onClick={() => selectSport(el.sid)}>
          <img className="sport-img" src={el.img} alt="" />
          {isActive && (
            <span className="sport-title">
              ({withCountFallback ? el.c || el.mt : el.c}){getSportName(el.sid)}
            </span>
          )}
        </div>
      );
    });

  const renderAll = step === 1 ? allList : secondSeries;

  return (
    <div className="tab-content-wrap">
      {sslList.length > 0 && (
        <>
          <div className="tab-content" ref={listRef} role="tablist">
            {renderSportItems(true)}
          </div>
          <div className="dropdown-wrap-switch" onClick={() => setShowFilter(!showFilter)}>
            <img className="tab-switch" style={{ visibility: showFilter ? "hidden" : "visible" }} src={sportTypeSwitch.src} alt="" />
          </div>
        </>
      )}

      {showFilter && (
        <>
          <div className="adm-dropdown-popup-mask-fullpage" onClick={() => setShowFilter(false)} />
          <div className="tab-content-wrap-popup">
            <div className="tab-content-container">
              <div className="tab-content" role="tablist">
                {renderSportItems(false)}
              </div>
              <div className="dropdown-wrap-switch" onClick={() => setShowFilter(false)}>
                <img className="tab-switch tab-switch-rotate" src={sportTypeSwitch.src} alt="" />
              </div>
            </div>

            <div className="tab-content-all-sports">
              <div className="all-sports-title">
                {step === 2 && <img className="all-sports-title-backArrow" src={backLeft.src} alt="" onClick={() => setStep(1)} />}
                <span>Mọi môn thể thao</span>
              </div>
              <div className="all-sports-list">
                {renderAll.map((el) => (
                  <div
                    key={el.sid}
                    className={`all-sports-item${sportId === el.sid ? " active" : ""}${el.isActive ? "" : " disabled"}${el.children.length ? " isHasSenondSeries" : ""}`}
                    onClick={() => {
                      if (!el.isActive) return;
                      if (el.sid === 10000 || el.sid === 10001) {
                        setSecondSeries(el.children);
                        setStep(2);
                        updateQuery({ sportId: null, sportIds: el.children.filter((c) => c.isActive).map((c) => c.sid), leagueIds: [] });
                      } else {
                        selectSport(el.sid);
                      }
                      setShowFilter(false);
                    }}
                  >
                    <div className="all-sports-item-inner">
                      <img className="all-sports-img" src={el.imgSmall} alt="" />
                      <span className="all-sports-item-title">{getSportName(el.sid)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** 顶部大分类 + 运动导航，对应 h5 SportsList/components/NavBar（结构沿用 antd-mobile Tabs 的类名，样式照搬） */
export function NavBar() {
  const statistics = useSports((s) => s.statistics);
  const type = useSports((s) => s.query.type);
  const sportId = useSports((s) => s.query.sportId);
  const updateQuery = useSports((s) => s.updateQuery);
  const tabListRef = useRef<HTMLDivElement>(null);

  const tabs = useMemo<NavTab[]>(
    () =>
      STAT_TABS.map((tab) => {
        const found = statistics?.sl.find((el) => el.ty === tab.type);
        return { ...tab, total: found?.tc || 0, ssl: found?.ssl ?? [] };
      }),
    [statistics],
  );

  // 当前运动在该分类下没有赛事时，自动切到排序最靠前的有赛事的运动
  useEffect(() => {
    if (!sportId) return;
    const tab = tabs.find((el) => el.type === type);
    if (!tab || tab.ssl.some((el) => el.sid === sportId && el.c > 0)) return;
    const active = new Set(tab.ssl.filter((el) => el.c > 0).map((el) => el.sid));
    const first = SPORTS_ORDER.find((sid) => active.has(sid));
    if (first) updateQuery({ sportId: first });
  }, [sportId, type, tabs, updateQuery]);

  const activeIndex = tabs.findIndex((el) => el.type === type);
  useEffect(() => {
    scrollChildToCenter(tabListRef.current, activeIndex);
  }, [activeIndex]);

  const activeTab = tabs[activeIndex];

  return (
    <div className="sports-nav">
      <div className="adm-tabs sports-nav-tabs">
        <div className="adm-tabs-header">
          <div className="adm-tabs-tab-list" role="tablist" ref={tabListRef}>
            {tabs.map((tab) => (
              <div key={tab.type} className="adm-tabs-tab-wrapper adm-tabs-tab-wrapper-stretch">
                <div
                  role="tab"
                  aria-selected={tab.type === type}
                  className={`adm-tabs-tab${tab.type === type ? " adm-tabs-tab-active" : ""}`}
                  onClick={() => {
                    if (tab.type === type) return;
                    updateQuery({ type: tab.type, sportId: tab.ssl[0]?.sid || 1, leagueIds: [], leagueId: null });
                  }}
                >
                  <div className="tab-header">
                    <div className="tab-header-content">
                      <div>{tab.desVi}</div>
                      <div>{tab.total}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {activeTab && (
          <div className="adm-tabs-content">
            <TabContent key={activeTab.type} item={activeTab} />
          </div>
        )}
      </div>
    </div>
  );
}
