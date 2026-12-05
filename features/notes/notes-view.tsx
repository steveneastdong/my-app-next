"use client";

import { useState } from "react";
import betRecordBg from "@/assets/h5/sports/notes/betRecordBg.jpg";
import iconCs from "@/assets/h5/common/svg/icon-cs.svg";
import { MenuButton } from "@/features/shell/header-actions";
import type { BetLanguage } from "@/domain/sports/bet-language";
import { showServiceHelp } from "@/features/shell/service-help";
import { LocalKey } from "@/lib/storage";
import { GameHistory } from "./game/game-history";
import { NotesLanguage } from "./core/language";
import { SportsNotes } from "./sports-notes";
import styles from "./notes.module.scss";

type Tab = "sport" | "game";
const TABS: { key: Tab; txt: string }[] = [
  { key: "sport", txt: "THỂ THAO 2Q" },
  { key: "game", txt: "SẢNH GAME" },
];

/**
 * 注单页，对应 h5 pages/notes + components/HeaderTabs。
 * 与 h5 一样切换标签只改页面状态、不改地址（底部导航只在 /notes/sport 显示）
 */
export function NotesView({ initialTab, language }: { initialTab: Tab; language: BetLanguage | null }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const index = TABS.findIndex((t) => t.key === tab);

  return (
    <NotesLanguage value={language}>
      <div className={styles.notesPage}>
        <img className={styles.betImg} src={betRecordBg.src} alt="" />
        <div className={styles.navBarTitle}>
          <div className={styles.leftBtnWrap}>
            <MenuButton className={styles.button} />
          </div>
          <div className={styles.titleCon}>
            <span className={styles.block} style={{ transform: `translateX(${index * 100}%)` }} />
            {TABS.map((t) => (
              <span
                key={t.key}
                className={`${styles.inActive} ${tab === t.key ? styles.active : ""}`}
                onClick={() => {
                  localStorage.removeItem(LocalKey.GameHistoryQuery);
                  setTab(t.key);
                }}
              >
                {t.txt}
              </span>
            ))}
          </div>
          <div className={styles.customer} onClick={showServiceHelp}>
            <img src={iconCs.src} alt="Chăm sóc khách hàng" />
          </div>
        </div>
        <div className={styles.notesTop}>{tab === "sport" ? <SportsNotes /> : <GameHistory />}</div>
      </div>
    </NotesLanguage>
  );
}
