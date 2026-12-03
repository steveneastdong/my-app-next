"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Marquee from "react-fast-marquee";
import speakerImg from "@/assets/h5/sports/notes/speaker.svg";
import { getTopBulletins, type Bulletin } from "./api";
import styles from "./event-notify.module.scss";

/** 赛事公告滚动条，点击进入公告列表 /detailList，对应 h5 notes/component/eventNotify */
export function EventNotify() {
  const router = useRouter();
  const [list, setList] = useState<Bulletin[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    getTopBulletins()
      .then((res) => {
        if (!alive) return;
        setFailed(false);
        if (!res.code) setList(res.data ?? []);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={styles.announcements} onClick={() => router.push("/detailList")}>
      <span className={styles.annTitle}>
        <img src={speakerImg.src} alt="" />
        <p className={styles.tip}>Thông báo：</p>
      </span>
      <div className={styles.tipContent}>
        {failed ? (
          <span>Hệ thống đang bảo trì, tải trang thất bại...</span>
        ) : (
          <Marquee speed={60} loop={0} pauseOnClick>
            {list.map((item, idx) => (
              <span key={item.id ?? idx} className={styles.marqueeText}>
                {item.content}
              </span>
            ))}
          </Marquee>
        )}
      </div>
    </div>
  );
}
