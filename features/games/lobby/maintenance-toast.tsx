"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";
import betLimitAlert from "@/assets/h5/sports/img/betLimit-alert.jpg";
import styles from "./maintenance-toast.module.scss";

/** 从体育页因维护跳转过来时（?showMaintenance=true）的提示 */
export function MaintenanceToast() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("showMaintenance") !== "true") return;
    toast(
      <div className={styles.toastContent}>
        <img src={betLimitAlert.src} alt="" />
        <span>Sảnh Thể Thao 2Q đang bảo trì</span>
      </div>,
      { className: styles.toast, duration: 4000, icon: null },
    );
    window.history.replaceState(null, "", url.pathname);
  }, []);
  return null;
}
