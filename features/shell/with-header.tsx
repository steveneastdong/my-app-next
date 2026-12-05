import type { ReactNode } from "react";
import iconCs from "@/assets/h5/common/svg/icon-cs.svg";
import { fileUrl } from "@/lib/files";
import { AppDownloadBar, HeaderLink, MenuButton } from "./header-actions";
import { NoticeBar } from "./notice";
import { NotifyBell } from "./notify-bell";
import type { ShellData } from "./core/server";
import { UserArea } from "./user";
import styles from "./with-header.module.scss";

/** 顶部“下载 App”横幅开关：暂时隐藏，需要恢复时改为 true */
const SHOW_APP_DOWNLOAD = false;

/** 带蓝色弧形头图的页面外壳，对应 h5 components/WithHeader */
export function WithHeader({
  data,
  children,
  isFixed,
  className = "",
}: {
  data: ShellData;
  children?: ReactNode;
  isFixed?: boolean;
  className?: string;
}) {
  return (
    <div>
      {SHOW_APP_DOWNLOAD && <AppDownloadBar />}
      <div className={`${styles.wrapper} ${className}`}>
        <div className={styles.bgfix} />
        <div className={isFixed ? styles.fixed : ""}>
          <div className={styles.header}>
            <div className={styles.bgfix} />
            <div className={styles.inner}>
              <MenuButton className={styles.button} />
              <div className={styles.logo}>
                {data.logoUrl && <img className={styles.img} src={fileUrl(data.logoUrl)} alt="" />}
              </div>
              <UserArea />
              <div className={styles.extra}>
                <div className={styles.button}>
                  <NotifyBell />
                </div>
                <HeaderLink href="/customerService" className={styles.button} label="Chăm sóc khách hàng">
                  <img src={iconCs.src} alt="" />
                </HeaderLink>
              </div>
            </div>
          </div>
          <NoticeBar notices={data.notices} />
        </div>
        {children}
      </div>
    </div>
  );
}
