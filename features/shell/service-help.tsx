"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { fileUrl } from "@/lib/files";
import { post } from "@/lib/request";
import styles from "./service-help.module.scss";

/**
 * 客服联系方式弹层，对应 h5 components/ServiceHelp（原来通过 PubSub 事件打开）。
 * 挂在布局里，任何地方调用 showServiceHelp() 打开。
 */
let visible = false;
const listeners = new Set<() => void>();
const setVisible = (next: boolean) => {
  visible = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const showServiceHelp = () => setVisible(true);

/** 客服联系方式，对应 h5 getContactList */
type Contact = { name: string; link: string; icon: string };
const getContactList = () => post<Contact[]>("/member/front/contactConfig/list", {});

/** 客服列表在整个页面会话内只请求一次 */
let contactsPromise: Promise<Contact[]> | null = null;
export function loadContacts() {
  contactsPromise ??= getContactList()
    .then((res) => (res.code === 0 ? res.data ?? [] : []))
    .catch(() => {
      contactsPromise = null;
      return [];
    });
  return contactsPromise;
}

export function ServiceHelpHost() {
  const open = useSyncExternalStore(subscribe, () => visible, () => false);
  const [list, setList] = useState<Contact[]>([]);

  useEffect(() => {
    if (open) void loadContacts().then((l) => setList(l.slice(0, 3)));
  }, [open]);

  if (!open) return null;
  return (
    <div className={styles.mask} onClick={() => setVisible(false)}>
      <div className={styles.popupWrap} onClick={(e) => e.stopPropagation()}>
        <div className={styles.title}>PHƯƠNG THỨC LIÊN HỆ</div>
        <div className={styles.list}>
          {list.map((item) => (
            <div key={item.name} className={styles.item} onClick={() => window.open(item.link)}>
              <div className={styles.svgWrap}>
                <img src={fileUrl(item.icon)} alt="" />
              </div>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
        <div className={styles.cancelBtn} onClick={() => setVisible(false)}>
          HỦY
        </div>
      </div>
    </div>
  );
}
