"use client";

import { useSyncExternalStore } from "react";

/** 登录态与 h5 一致：token / userName 存在 localStorage */
const EVENT = "h5-session-change";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};

const read = (key: string) => () => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export function useSession() {
  const userName = useSyncExternalStore(subscribe, read("userName"), () => null);
  const token = useSyncExternalStore(subscribe, read("token"), () => null);
  return { userName, token, isLogin: !!token };
}

export const getToken = () => read("token")();
export const hasUser = () => !!read("userName")();

/** 登录成功后写入登录信息并通知各处刷新 */
export function setSession(token: string, userName: string) {
  try {
    window.localStorage.setItem("token", token);
    window.localStorage.setItem("userName", userName);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** 清空登录信息（对应 h5 的 clearAllStorage + localStorage.clear） */
export function clearSession() {
  try {
    window.localStorage.clear();
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
