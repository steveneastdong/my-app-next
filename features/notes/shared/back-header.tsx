"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import backSvg from "@/assets/h5/common/svg/back.svg";
import iconCs from "@/assets/h5/common/svg/icon-cs.svg";
import { showServiceHelp } from "@/features/shell/service-help";
import styles from "./back-header.module.scss";

/** 带返回按钮的页头 + 白色圆角内容区，对应 h5 components/WithBackHeader（只迁移注单模块用到的部分） */
export function WithBackHeader({ title, goBack, className = "", children }: { title: ReactNode; goBack?: () => void; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <div className={styles.wrap}>
      <div className={styles.headerBar}>
        <a className={styles.backwards} onClick={() => (goBack ? goBack() : router.back())}>
          <img src={backSvg.src} alt="back" />
        </a>
        <div className={styles.titleContent}>{title}</div>
        <a className={styles.liveChat} onClick={showServiceHelp}>
          <img src={iconCs.src} alt="Chăm sóc khách hàng" />
        </a>
      </div>
      <div className={`${styles.contentWrap} ${styles.isHaveBorder} ${className}`}>{children}</div>
    </div>
  );
}
