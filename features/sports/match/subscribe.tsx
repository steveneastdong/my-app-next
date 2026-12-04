"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import starSvg from "@/assets/h5/sports/svg/star.svg";
import starUnSubscribeSvg from "@/assets/h5/sports/svg/star-unSubscribe.svg";
import { useSession } from "@/lib/session";
import { postMatchSubscribe } from "../core/api";
import { useSports } from "../core/store";
import type { MatchItem } from "@/lib/sports/types";

/** 关注 / 取消关注，未登录跳登录页；成功后立即刷新统计和列表 */
export function useToggleSubscribe() {
  const router = useRouter();
  const { isLogin } = useSession();
  const refetchNow = useSports((s) => s.refetchNow);

  return async (e: React.MouseEvent, item: MatchItem, type: number) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isLogin) {
      router.push("/login");
      return;
    }
    const next = !item.subscribe;
    try {
      await postMatchSubscribe({ matchId: item.id, sportId: item.sid, isSubscribe: next, type, userName: localStorage.getItem("userName") });
    } catch {}
    refetchNow();
    toast(
      <div className={next ? "dialog-success dialog-success-subscribe" : "dialog-success dialog-success-unsubscribe"}>
        <div className="iconStarSvg">
          <img src={(next ? starSvg : starUnSubscribeSvg).src} alt="" />
        </div>
        <span className="succsss-dialog-text">{next ? "THÊM THÀNH CÔNG" : "HỦY YÊU THÍCH"}</span>
      </div>,
      { className: "fix-toast-container", style: { margin: 0, padding: 0 }, duration: 3000, icon: null },
    );
  };
}
