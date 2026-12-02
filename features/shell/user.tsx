"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import registerImg from "@/assets/h5/common/img/register/register_home.webp";
import refreshImg from "@/assets/h5/sports/img/SportsList/refresh.png";
import walletImg from "@/assets/h5/sports/img/SportsList/wallet.png";
import { post } from "@/lib/h5/request";
import { useSession } from "@/lib/h5/session";
import styles from "./user.module.scss";

type Amount = { totalAvailableAmount?: number | string };

/** 页头右侧：未登录显示登录/注册，已登录显示余额和充值，对应 h5 WithHeader/User */
export function UserArea() {
  const { userName } = useSession();
  const [balance, setBalance] = useState<number | string>("");
  const [loading, setLoading] = useState(false);

  const refreshBalance = async (url = "/member/refreshUserAmount") => {
    setLoading(true);
    try {
      const res = await post<Amount>(url, {});
      setBalance(res.data?.totalAvailableAmount ?? "");
    } catch {
      // 余额刷新失败不打断页面
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!userName) return;
    let cancelled = false;
    post<Amount>("/member/refreshUserAmountOfLast", {})
      .then((res) => !cancelled && setBalance(res.data?.totalAvailableAmount ?? ""))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userName]);

  if (!userName) {
    return (
      <div className={styles.user}>
        <Link href="/login" prefetch={false} className={`${styles.button} ${styles.buttonBlue}`}>
          ĐĂNG NHẬP
        </Link>
        <Link href="/register" prefetch={false}>
          <img src={registerImg.src} className={styles.regButton} alt="register" />
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.user}>
      <div className={styles.wallet}>
        <img className={styles.icon} src={walletImg.src} alt="" />
        <div className={styles.amount}>{balance}</div>
        <img
          className={`${styles.refresh} ${loading ? styles.refreshing : ""}`}
          src={refreshImg.src}
          alt="refresh"
          onClick={() => refreshBalance()}
        />
      </div>
      <Link href="/deposit" prefetch={false} className={`${styles.button} ${styles.buttonBlue}`}>
        NẠP TIỀN
      </Link>
    </div>
  );
}
