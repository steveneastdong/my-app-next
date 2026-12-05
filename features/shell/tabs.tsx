"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import gameNavActive from "@/assets/h5/sports/img/SportsList/game-nav-active.png";
import gameNav from "@/assets/h5/sports/img/SportsList/game-nav.png";
import liveNavActive from "@/assets/h5/sports/img/SportsList/live-nav-active.png";
import liveNav from "@/assets/h5/sports/img/SportsList/live-nav.png";
import orderNavActive from "@/assets/h5/sports/img/SportsList/order-nav-active.png";
import orderNav from "@/assets/h5/sports/img/SportsList/order-nav.png";
import userNavActive from "@/assets/h5/sports/img/SportsList/user-nav-active.png";
import userNav from "@/assets/h5/sports/img/SportsList/user-nav.png";
import iconSoccer from "@/assets/h5/common/svg/icon-soccer.svg";
import sportMainActive from "@/assets/h5/common/img/sport-main-active.png";
import sportMain from "@/assets/h5/common/img/sport-main.png";
import { setTabbarVisible, useTabbarVisible } from "./core/tabbar-visibility";
import styles from "./tabs.module.scss";

const TABS = [
  { title: "Live", icon: liveNav, iconActive: liveNavActive, height: 40, kind: "live", path: "/square" },
  { title: "Sảnh Game", icon: gameNav, iconActive: gameNavActive, height: 40, kind: "games", path: "/games" },
  { title: "Thể Thao", icon: sportMain, iconActive: sportMainActive, height: 120, kind: "main", path: "/sports" },
  { title: "Vé Cược", icon: orderNav, iconActive: orderNavActive, height: 40, kind: "notes", path: "/notes/sport" },
  { title: "Tôi", icon: userNav, iconActive: userNavActive, height: 40, kind: "mine", path: "/mine" },
] as const;

/** 只在这些页面显示底部导航（与 h5 一致） */
const TAB_ROUTES = ["/square", "/live", "/sports", "/games", "/notes/sport", "/mine", "/sportMaintenance"];

/** 底部导航，对应 h5 components/Tabs。liveUrl 为系统配置里的外部直播地址 */
export function Tabs({ liveUrl }: { liveUrl: string | null }) {
  const pathname = usePathname();
  const visible = useTabbarVisible();
  if (!TAB_ROUTES.includes(pathname)) return null;

  return (
    <div className={`${styles.wrap} ${visible ? "" : styles.hide}`}>
      <div className={styles.footer}>
        {/* 中间带凹槽的白色底板 */}
        <svg className={styles.bg} xmlns="http://www.w3.org/2000/svg" viewBox="21 17 750 97" preserveAspectRatio="none" aria-hidden>
          <path
            d="M771 113C771 113.552 770.552 114 750 114H22C21.4477 114 21 113.552 21 113V17H316.294C326.927 17 334.391 27.8661 334.391 38.5C334.391 72.4655 361.925 100 395.891 100C429.856 100 457.391 72.4655 457.391 38.5C457.391 27.8661 464.854 17 475.488 17H771V113Z"
            fill="#ffffff"
          />
        </svg>
        <nav className={styles.content}>
          {TABS.map((item) => {
            const isActive = pathname === item.path;
            const isMain = item.kind === "main";
            return (
              <Link
                key={item.kind}
                href={item.path}
                prefetch={false}
                className={`${styles.tabItem} ${styles[item.kind]} ${isActive ? styles.active : ""}`}
                onClick={(e) => {
                  setTabbarVisible(true);
                  // Live 入口不走站内路由，直接打开外部直播站
                  if (item.kind === "live") {
                    e.preventDefault();
                    if (liveUrl) window.open(liveUrl, "_blank");
                  }
                }}
              >
                <div className={styles.navImg}>
                  <img src={(isActive ? item.iconActive : item.icon).src} alt="" style={{ height: `calc(${item.height} * var(--h5-px))` }} />
                  {isMain && <img className={styles.mainIcon} src={iconSoccer.src} alt="" />}
                  {isMain && <span className={styles.mainTitle}>{item.title}</span>}
                </div>
                {!isMain && <span className={styles.title}>{item.title}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
