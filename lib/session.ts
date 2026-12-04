"use client";

import { useSyncExternalStore } from "react";
import { useHydrated } from "./hooks";
import { LocalKey } from "./storage";

/** 登录态与 h5 一致：token / userName 存在 localStorage */
const EVENT = "h5-session-change";

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

type Session = { userName: string | null; token: string | null };

/**
 * 所有 useSession 共用一组 window 监听（storage + 本页登录 / 登出事件），
 * 快照按值缓存：登录信息没变时返回同一个对象，组件不会重新渲染
 */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  if (listeners.size === 0) {
    window.addEventListener("storage", notify);
    window.addEventListener(EVENT, notify);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      window.removeEventListener("storage", notify);
      window.removeEventListener(EVENT, notify);
    }
  };
};

let snapshot: Session = { userName: null, token: null };
const getSnapshot = () => {
  const userName = read(LocalKey.UserName);
  const token = read(LocalKey.Token);
  if (userName !== snapshot.userName || token !== snapshot.token) snapshot = { userName, token };
  return snapshot;
};
const SERVER_SNAPSHOT: Session = { userName: null, token: null };
const getServerSnapshot = () => SERVER_SNAPSHOT;

/**
 * ready：登录信息是否已从 localStorage 读到。
 * 水合时用的是服务端快照（未登录），水合完成后才换成真实值；
 * 依赖登录态发请求的 effect 应等 ready 再发，否则登录用户会先按未登录请求一次
 */
export function useSession() {
  const { userName, token } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useHydrated();
  return { userName, token, isLogin: !!token, ready };
}

export const getToken = () => read(LocalKey.Token);
export const getUserName = () => read(LocalKey.UserName);
export const hasUser = () => !!read(LocalKey.UserName);

/** 登录成功后写入登录信息并通知各处刷新 */
export function setSession(token: string, userName: string) {
  try {
    window.localStorage.setItem(LocalKey.Token, token);
    window.localStorage.setItem(LocalKey.UserName, userName);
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
