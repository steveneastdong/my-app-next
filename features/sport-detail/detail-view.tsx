"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePolling } from "@/lib/use-polling";
import type { SportsLanguage } from "@/domain/sports/types";
import { fbApiUrl } from "@/lib/fb-api";
import { getMatchDetail } from "./core/api";
import { cacheOdds, OUTRIGHT_MATCH } from "./core/constants";
import { DetailContext, type DetailContextValue, type MenuKey } from "./core/context";
import { DetailHeader } from "./header/header";
import { MatchInfo } from "./info/match-info";
import { EmptyContent, Menus, OutrightCaption, Sections, Tags } from "./odds/odds";
import { Spinner } from "./timer";
import type { MatchDetail } from "./core/types";
import styles from "./detail.module.scss";

export interface DetailViewProps {
  matchId: number;
  initial: MatchDetail | null;
  language: SportsLanguage | null;
  /** 服务端拿到的 FB 服务地址，浏览器直接复用 */
  apiUrl: string | null;
  type: number;
  initialMenu: MenuKey;
  liveGuideVideo: string | null;
}

/** 首屏数据没取到时的加载状态，对应 h5 SportDetail 的 _Loading */
export function DetailLoading() {
  return (
    <div className={styles.loading}>
      <Spinner />
    </div>
  );
}

/**
 * 赛事详情 /sport-detail/[matchId]，对应 h5 pages/Sports/SportDetail：
 * 首屏用服务端取到的数据直接渲染，之后每 5 秒刷新（后台暂停），刷新前记下当前赔率用来显示涨跌
 */
export function DetailView({ matchId, initial, language, apiUrl, type, initialMenu, liveGuideVideo }: DetailViewProps) {
  const [data, setData] = useState<MatchDetail | undefined>(initial ?? undefined);
  const [cachedOdds, setCachedOdds] = useState<Record<string, number>>({});
  const [currentMenu, setCurrentMenu] = useState<MenuKey>(initialMenu);
  const [currentTag, setCurrentTag] = useState("all");
  const [hidden, setHidden] = useState<string[]>([]);
  const [showSiblings, setShowSiblings] = useState(false);

  useEffect(() => {
    void fbApiUrl(apiUrl);
  }, [apiUrl]);

  const dataRef = useRef(data);
  const load = useCallback(async () => {
    setCachedOdds(cacheOdds(dataRef.current?.mg));
    const res = await getMatchDetail(matchId);
    if (res.code !== 0) return false;
    dataRef.current = res.data;
    setData(res.data);
    return true;
  }, [matchId]);
  const runNow = usePolling(load, 5000);

  // 服务端没取到时立即请求
  useEffect(() => {
    if (!initial) void runNow();
  }, [initial, runNow]);

  if (!data) return <DetailLoading />;

  const value: DetailContextValue = {
    data,
    language,
    type,
    liveGuideVideo,
    currentMenu,
    setCurrentMenu,
    currentTag,
    setCurrentTag,
    hidden,
    setHidden,
    cachedOdds,
    showSiblings,
    setShowSiblings,
  };
  const isOutright = data.ty === OUTRIGHT_MATCH;
  const isBet = currentMenu === "bet";

  return (
    <DetailContext.Provider value={value}>
      <DetailHeader />
      <div className={`${styles.wrapper} ${isOutright ? styles.outright : ""} ${isBet ? "" : styles.notBet} ${showSiblings ? styles.hidden : ""}`}>
        {!isOutright && <MatchInfo />}
        <div className={styles.sticky}>
          {!isOutright && <Menus />}
          {!isOutright && isBet && <Tags />}
          {isOutright && <OutrightCaption />}
        </div>
        {isBet ? (
          <Sections />
        ) : (
          <div className={styles.notBetContent}>
            <EmptyContent />
          </div>
        )}
      </div>
    </DetailContext.Provider>
  );
}
