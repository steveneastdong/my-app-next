"use client";

import { useEffect } from "react";
import { setSessionExpiredHandler } from "@/lib/h5/request";
import { clearSession } from "@/lib/h5/session";
import { alertModal } from "./modal";

let open = false;

/** 登出提示：同时有多个请求过期时只弹一次，关闭后回登录页，对应 h5 api/index.ts 里 code 5 的处理 */
function showLogoutAlert(msg: string) {
  if (open) return;
  open = true;
  void alertModal(msg, {
    confirmText: "BIẾT RỒI",
    subTitle: "ĐĂNG XUẤT!",
    onClose: () => {
      open = false;
      clearSession();
      location.href = "/login";
    },
  });
}

/** 向请求层注册登录过期时的处理（放在页面外壳里，所有页面生效） */
export function SessionExpiredHost() {
  useEffect(() => setSessionExpiredHandler(showLogoutAlert), []);
  return null;
}
