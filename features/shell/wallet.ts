"use client";

import { create } from "zustand";
import { post } from "@/lib/h5/request";

type Amount = { totalAvailableAmount?: number | string };

/** 钱包余额，页头和投注单共用，对应 h5 stores/wallet 的 useWalletInfoStore */
export const useWallet = create<{ balance: number | string; setBalance: (v: number | string) => void }>()((set) => ({
  balance: "",
  setBalance: (balance) => set({ balance }),
}));

/**
 * 刷新余额：refreshUserAmountOfLast 取最近一次的余额（快），refreshUserAmount 向三方重新拉取。
 * 失败不打断页面
 */
export async function refreshBalance(url: "/member/refreshUserAmountOfLast" | "/member/refreshUserAmount" = "/member/refreshUserAmountOfLast") {
  try {
    const res = await post<Amount>(url, {});
    useWallet.getState().setBalance(res.data?.totalAvailableAmount ?? "");
  } catch {}
}
