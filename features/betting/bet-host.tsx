"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import cartCenterImg from "@/assets/h5/sports/img/betCart-center.png";
import { fetchFbToken } from "@/lib/fb-api";
import { useSession } from "@/lib/session";
import { BetList } from "./bet-list";
import { useOrderSocket } from "@/domain/sports/order-events";
import type { BetLanguage } from "@/domain/sports/bet-language";
import { useBetStore } from "@/domain/sports/bet-store";
import "./betting.scss";

/** 只在体育列表、直播和赛事详情页显示悬浮的投注单按钮 */
const showCart = (pathname: string) => ["/sports", "/live", "/liveBroadcastSchedule"].includes(pathname) || pathname.includes("/sport-detail");

/**
 * 投注单入口，挂在布局里跨页面保持，对应 h5 pages/sports/Betting：
 * 右下角悬浮按钮（显示选中数量）+ 投注单弹窗；登录后连接订单推送
 */
export function BetHost({ language }: { language: BetLanguage | null }) {
  const pathname = usePathname();
  const { token, userName } = useSession();
  const count = useBetStore((s) => s.betList.length);
  const setVisible = useBetStore((s) => s.setVisible);

  // 投注单存在 localStorage，进入浏览器后再读出来；读完之前不渲染弹窗
  // （弹窗挂载时就会写状态，先写会把存着的投注单覆盖成空的）
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void Promise.resolve(useBetStore.persist.rehydrate()).then(() => setReady(true));
  }, []);
  useOrderSocket(token);

  // 登录后换取 FB 令牌（查询投注限额、赔率要用），与 h5 一样每次登录 / 进入页面时取一次
  useEffect(() => {
    if (userName) void fetchFbToken();
  }, [userName]);

  return (
    <>
      {ready && count > 0 && showCart(pathname) && (
        <div className="bet-cart-container" onClick={() => setVisible(true)}>
          <div className="bet-cart-wrap">
            <div className="bet-cart-num">{count}</div>
            <img className="bet-cart-img-center" src={cartCenterImg.src} alt="" />
          </div>
        </div>
      )}
      {ready && <BetList language={language} />}
    </>
  );
}
