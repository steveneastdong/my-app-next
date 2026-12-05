"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import registerImg from "@/assets/h5/common/img/register/register_home.webp";
import refreshImg from "@/assets/h5/sports/img/SportsList/refresh.png";
import walletImg from "@/assets/h5/sports/img/SportsList/wallet.png";
import { useSession } from "@/lib/session";
import styles from "./user.module.scss";
import { refreshBalance, useWallet } from "@/domain/wallet";

/** 页头右侧：未登录显示登录/注册，已登录显示余额和充值，对应 h5 WithHeader/User */
export function UserArea() {
  const { userName } = useSession();
  const balance = useWallet((s) => s.balance);
  const [loading, setLoading] = useState(false);

  const onRefresh = async () => {
    setLoading(true);
    await refreshBalance("/member/refreshUserAmount");
    setLoading(false);
  };

  useEffect(() => {
    if (userName) void refreshBalance();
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
          onClick={onRefresh}
        />
      </div>
      <Link href="/deposit" prefetch={false} className={`${styles.button} ${styles.buttonBlue}`}>
        NẠP TIỀN
      </Link>
    </div>
  );
}
