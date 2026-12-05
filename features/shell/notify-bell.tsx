"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { post } from "@/lib/request";
import { useSession } from "@/lib/session";
import styles from "./notify-bell.module.scss";

/** 消息铃铛：登录后显示未读数，点击进入站内信，对应 h5 components/Notifty */
export function NotifyBell() {
  const { isLogin } = useSession();
  const { data: count = 0 } = useQuery({
    queryKey: ["shell", "unread-count"],
    queryFn: async ({ signal }) => {
      const { code, data } = await post<{ newsUnReadCount?: number; hotMatchUnReadCount?: number }>(
        "/sport/hot/match/unread/count",
        { channelType: 1 },
        { signal },
      );
      // 接口返回业务失败时抛出，角标保留上一次的未读数（返回 0 会把角标清掉）
      if (code) throw new Error(`未读数接口返回 code ${code}`);
      return (data?.newsUnReadCount ?? 0) + (data?.hotMatchUnReadCount ?? 0);
    },
    enabled: isLogin,
  });

  const shown = isLogin ? count : 0;

  return (
    <Link href="/siteMessage" prefetch={false} className={styles.container} aria-label="Thông báo">
      {shown > 0 && <span className={styles.dot}>{shown < 100 ? shown : "9+"}</span>}
      <svg className={styles.bell} viewBox="0 0 53 53" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          className={styles.clapper}
          d="M42.7094 31.9961L40.501 28.3303C40.0373 27.5132 39.6177 25.9674 39.6177 25.062V19.4749C39.6177 14.2853 36.5702 9.8024 32.1756 7.70448C31.0273 5.67281 28.9073 4.41406 26.4781 4.41406C24.071 4.41406 21.9069 5.71698 20.7586 7.77073C16.4524 9.91281 13.4711 14.3516 13.4711 19.4749V25.062C13.4711 25.9674 13.0515 27.5132 12.5878 28.3082L10.3574 31.9961C9.47403 33.4757 9.27528 35.1099 9.82736 36.6116C10.3574 38.0911 11.6161 39.2395 13.2503 39.7916C17.5344 41.2491 22.0394 41.9557 26.5444 41.9557C31.0494 41.9557 35.5544 41.2491 39.8385 39.8136C41.3844 39.3057 42.5769 38.1353 43.151 36.6116C43.7252 35.0878 43.5706 33.4095 42.7094 31.9961Z"
          fill="white"
        />
        <path
          d="M32.7486 44.1861C31.8211 46.7478 29.3698 48.5807 26.499 48.5807C24.7544 48.5807 23.0319 47.8741 21.8173 46.6153C21.1107 45.9528 20.5807 45.0695 20.2715 44.1641C20.5586 44.2082 20.8457 44.2303 21.1548 44.2745C21.6627 44.3407 22.1928 44.407 22.7228 44.4511C23.9815 44.5616 25.2623 44.6278 26.5432 44.6278C27.8019 44.6278 29.0607 44.5616 30.2973 44.4511C30.7611 44.407 31.2248 44.3849 31.6665 44.3186C32.0198 44.2745 32.3732 44.2303 32.7486 44.1861Z"
          fill="white"
        />
      </svg>
    </Link>
  );
}
