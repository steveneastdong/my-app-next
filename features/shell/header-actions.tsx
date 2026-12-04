"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import appdown from "@/assets/h5/sports/img/appdown.gif";
import closeImg from "@/assets/h5/sports/img/close.png";
import iconMenu from "@/assets/h5/common/svg/icon-menu.svg";
import { LocalKey, SessionKey } from "@/lib/storage";
import styles from "./with-header.module.scss";

/** 顶部 App 下载条 */
export function AppDownloadBar() {
  const router = useRouter();
  return (
    <div
      className={styles.appDownloadGif}
      onClick={() => {
        sessionStorage.setItem(SessionKey.EntryPosition, "top");
        router.push("/h5appdown");
      }}
    >
      <img src={appdown.src} alt="appdown.gif" />
      <img
        className={styles.close}
        src={closeImg.src}
        alt="close"
        onClick={(e) => {
          e.stopPropagation();
          localStorage.setItem(LocalKey.AppDownloadClosed, "1");
          document.documentElement.dataset.hideAppDownload = "true";
        }}
      />
    </div>
  );
}

/** 左上角菜单按钮：h5 中打开体育赛事设置面板，该面板属于 sports 模块，迁移后在这里接入 */
export function MenuButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} aria-label="Menu" onClick={() => window.dispatchEvent(new Event("h5:show-sport-setting"))}>
      <img src={iconMenu.src} alt="" />
    </button>
  );
}

export function HeaderLink({ href, className, label, children }: { href: string; className?: string; label: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} aria-label={label} prefetch={false}>
      {children}
    </Link>
  );
}
