"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";
import betLimitAlert from "@/assets/h5/sports/img/betLimit-alert.jpg";

/** 从体育页因维护跳转过来时（?showMaintenance=true）的提示 */
export function MaintenanceToast() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("showMaintenance") !== "true") return;
    toast(
      <div className="flex items-center">
        <img className="mr-10 size-30" src={betLimitAlert.src} alt="" />
        <span>Sảnh Thể Thao 2Q đang bảo trì</span>
      </div>,
      { className: "mt-80 fs-24", duration: 4000, icon: null },
    );
    window.history.replaceState(null, "", url.pathname);
  }, []);
  return null;
}
