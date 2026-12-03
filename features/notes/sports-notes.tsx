"use client";

import { useState } from "react";
import refreshImg from "@/assets/h5/sports/img/SportsList/refresh.png";
import { EventNotify } from "./event-notify";
import { Settled } from "./settled";
import { useUnsettledCount } from "./store";
import { Unsettled } from "./unsettled";
import styles from "./sports-notes.module.scss";

/** 体育注单：未结算 / 已结算切换 + 公告条，对应 h5 notes/component/sports */
export function SportsNotes() {
  const count = useUnsettledCount();
  const [index, setIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  // 点刷新图标时立即重新拉一次未结算列表（h5 只转圈，列表靠 5 秒轮询）
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    setTimeout(() => setRefreshing(false), 2000);
  };

  return (
    <>
      <div className={styles.notesTopWrap}>
        <div className={styles.sportHeader}>
          <span className={styles.block} style={{ transform: `translateX(${index * 100}%)` }} />
          <div className={`${styles.boxItem} ${index === 0 ? styles.sportActive : ""}`} onClick={() => setIndex(0)}>
            {count > 0 && <span className={styles.badge}>{count}</span>}
            <span>Chưa thanh toán</span>
            {index === 0 && (
              <img
                className={`${styles.refreshImg} ${refreshing ? styles.refreshImgRotation : ""}`}
                src={refreshImg.src}
                alt="refresh"
                onClick={refresh}
              />
            )}
          </div>
          <div className={`${styles.boxItem} ${index === 1 ? styles.sportActive : ""}`} onClick={() => setIndex(1)}>
            <span>Đã thanh toán</span>
          </div>
        </div>
        <div className={styles.ann}>
          <EventNotify />
        </div>
      </div>
      <div className={styles.settleCon}>{index === 1 ? <Settled /> : <Unsettled refreshKey={refreshKey} />}</div>
    </>
  );
}
