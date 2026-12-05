"use client";

import Link from "next/link";
import Marquee from "react-fast-marquee";
import iconSpeaker from "@/assets/h5/common/svg/icon-speaker.svg";
import type { Notice } from "./core/server";
import styles from "./notice.module.scss";

/** 页头下方的跑马灯公告，点击进入站内信，对应 h5 WithHeader/Notice */
export function NoticeBar({ notices }: { notices: Notice[] }) {
  return (
    <div className={styles.notice}>
      <img className={styles.speaker} src={iconSpeaker.src} alt="" />
      <Link href="/siteMessage" prefetch={false} className={styles.content}>
        <Marquee pauseOnHover pauseOnClick>
          {notices.map((el) => (
            <span key={el.id} className={styles.item}>
              {el.radioTxt}
            </span>
          ))}
        </Marquee>
      </Link>
    </div>
  );
}
