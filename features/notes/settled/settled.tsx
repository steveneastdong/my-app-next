"use client";

import { useRef, useState } from "react";
import { usePagedList } from "@/lib/use-paged-list";
import { getOrderList } from "../core/api";
import { CenterAlert, ListFooter, NoData } from "../shared/common";
import { FilterIcon, Spin } from "../shared/filter-kit";
import type { OrderList, OrderStat } from "../core/types";
import { formatFloat, timeOptions } from "../core/utils";
import { MatchResultDialog } from "./match-result";
import { SettleCollusionPanel, SettleSinglePanel } from "./settled-cards";
import { FilterPanel, type Query } from "./settled-filter";
import styles from "./settled.module.scss";

const PAGE_SIZE = 30;

/** 汇总：总单数、投注额、输赢 */
function Summary({ totalInfo, onFilter }: { totalInfo?: OrderStat; onFilter: () => void }) {
  const pa = totalInfo?.pa;
  return (
    <div className={styles.countAreaWrap}>
      <div className={styles.countArea}>
        <span className={styles.countSide}>
          <span className={styles.countItem}>
            <p>TỔNG ĐƠN</p>
            <p>{totalInfo?.ct ?? 0} VÉ</p>
          </span>
          <span className={styles.countItem}>
            <p>TIỀN CƯỢC</p>
            <p>{formatFloat(totalInfo?.sa ?? 0)}</p>
          </span>
          <span className={styles.countItem}>
            <p>
              <i className={styles.win}>THẮNG</i>/<i className={styles.lose}>THUA</i>
            </p>
            <p style={{ color: pa !== undefined && pa > 0 ? "var(--color-green-2q)" : pa === 0 ? undefined : "var(--color-red-2q)" }}>{formatFloat(pa ?? 0)}</p>
          </span>
        </span>
        <FilterIcon className={styles.calendar} onClick={onFilter} />
      </div>
    </div>
  );
}

/** 已结算注单列表 + 统计 + 筛选弹窗，对应 h5 notes/component/sports/settle */
export function Settled() {
  const [options] = useState(timeOptions);
  const [query, setQuery] = useState<Query>(() => ({ time: options[0].time, status: undefined }));
  const [filterOpen, setFilterOpen] = useState(false);
  const [totalInfo, setTotalInfo] = useState<OrderStat | undefined>();
  const sentinel = useRef<HTMLDivElement>(null);

  const { list, loading, error, noMore, empty, retry } = usePagedList<OrderList>({
    key: JSON.stringify(query),
    sentinel,
    fetchPage: async (page, signal) => {
      const res = await getOrderList(
        {
          data: {
            currencyId: 1000,
            startTime: query.time[0],
            endTime: query.time[1],
            betStatus: query.status,
            isSettled: !query.status || query.status === 5 ? true : null,
          },
          current: page,
          size: PAGE_SIZE,
        },
        signal,
      );
      if (res.code || !res.data) throw res;
      const { list: rows, current, sts, pages } = res.data;
      if (!signal.aborted) setTotalInfo(sts?.[0]);
      return { list: (rows ?? []).filter((el) => el.orderInfo.length > 0), noMore: current >= pages };
    },
  });

  return (
    <div className={styles.settleCon}>
      <Summary totalInfo={totalInfo} onFilter={() => setFilterOpen(true)} />

      <CenterAlert className={styles.selectPopup} visible={filterOpen} onClose={() => setFilterOpen(false)}>
        <FilterPanel
          query={query}
          options={options}
          onSubmit={(q) => {
            setFilterOpen(false);
            setQuery(q);
          }}
        />
      </CenterAlert>

      {loading && list.length === 0 && (
        <div className={styles.loading}>
          <Spin />
        </div>
      )}
      {empty ? (
        <NoData />
      ) : (
        <MatchResultDialog>
          <ul className={styles.listCon}>
            {list.map((row) => (row.seriesType === 0 ? <SettleSinglePanel key={row.orderNo} item={row} /> : <SettleCollusionPanel key={row.orderNo} item={row} />))}
          </ul>
          <span className={styles.loadMore}>
            <ListFooter ref={sentinel} noMore={noMore} error={error} onRetry={retry} />
          </span>
        </MatchResultDialog>
      )}
    </div>
  );
}
