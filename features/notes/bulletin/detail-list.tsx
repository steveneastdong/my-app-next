"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { usePagedList } from "@/lib/h5/use-paged-list";
import { getBulletinPage, type Bulletin } from "../core/api";
import { WithBackHeader } from "../shared/back-header";
import { ListFooter } from "../shared/common";
import { formatDate } from "../core/utils";
import styles from "./detail-list.module.scss";

/** 全部赛事公告 /detailList，对应 h5 notes/component/eventNotify/detailList */
export function DetailList() {
  const router = useRouter();
  const sentinel = useRef<HTMLDivElement>(null);
  const { list, error, noMore, retry } = usePagedList<Bulletin>({
    key: "bulletin",
    sentinel,
    fetchPage: async (page, signal) => {
      const res = await getBulletinPage(page, 20, signal);
      if (res.code || !res.data) throw res;
      return { list: res.data.list, noMore: page >= res.data.totalPage };
    },
  });

  return (
    <WithBackHeader title="THÔNG BÁO" goBack={() => router.replace("/notes/sport")} className={styles.detailList}>
      <div className={styles.listCon}>
        {(list.length > 0 || error) && (
          <ul>
            {list.map((even) => (
              <li key={even.id}>
                <div className={styles.item}>
                  <div className={styles.header}>
                    <span className={styles.title}>{even.title}</span>
                    <span className={styles.contentStyle}>{formatDate(even.publishTime, true)}</span>
                  </div>
                  <div className={styles.contentStyle}>{even.content}</div>
                </div>
              </li>
            ))}
            <span className={styles.loadMore}>
              <ListFooter ref={sentinel} noMore={noMore} error={error} onRetry={retry} />
            </span>
          </ul>
        )}
      </div>
    </WithBackHeader>
  );
}
