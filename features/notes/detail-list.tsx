"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getBulletinPage, type Bulletin } from "./api";
import { WithBackHeader } from "./back-header";
import { LoadMore } from "./common";
import { formatDate } from "./utils";
import styles from "./detail-list.module.scss";

/** 全部赛事公告 /detailList，对应 h5 notes/component/eventNotify/detailList */
export function DetailList() {
  const router = useRouter();
  const [list, setList] = useState<Bulletin[]>([]);
  const [page, setPage] = useState(0);
  const [totalPage, setTotalPage] = useState(10);

  const fetchPage = useCallback(async (p: number) => {
    try {
      const res = await getBulletinPage(p, 20);
      if (res.code || !res.data) return;
      const { list: rows, totalPage: total } = res.data;
      setList((last) => (p === 1 ? rows : [...last, ...rows]));
      setTotalPage(total);
      setPage(p);
    } catch {
      // 请求失败保持原列表
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 进入页面拉第一页
    void fetchPage(1);
  }, [fetchPage]);

  return (
    <WithBackHeader title="THÔNG BÁO" goBack={() => router.replace("/notes/sport")} className={styles.detailList}>
      <div className={styles.listCon}>
        {list.length > 0 && (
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
              <LoadMore hasMore={page < totalPage} loadMore={() => fetchPage(page + 1)} />
            </span>
          </ul>
        )}
      </div>
    </WithBackHeader>
  );
}
