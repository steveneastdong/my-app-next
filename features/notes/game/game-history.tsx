"use client";

import { hashKey, keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import downArrow from "@/assets/h5/sports/notes/downArrow.svg";
import manageImg from "@/assets/h5/sports/notes/manage.svg";
import { fileUrl } from "@/lib/files";
import { LocalKey } from "@/lib/storage";
import { getGameBetTotal } from "../core/api";
import { CancelButton, CenterAlert, h5px, LinkButton, ListFooter, SubmitButton } from "../shared/common";
import { DateRangeInputs, FilterIcon, Spin, twoMonthsAgo, useDraftRange, WinLost } from "../shared/filter-kit";
import type { GameBetSum } from "../core/types";
import { formatFloat, GAME_CONFIG, timeOptions } from "../core/utils";
import styles from "./game-history.module.scss";

type Query = { startTime: number; endTime: number; gameType?: number | null; gameDevice: string };
type GameOption = (typeof GAME_CONFIG)[number];

/** 从 /gameSport 返回时恢复上次的筛选条件（h5 用 location.state = 'backHistory' + localStorage betHistory） */
export const BACK_FLAG = "betHistoryBack";
/** 进入 /gameSport 时带过去的数据（h5 用 location.state） */
export const GAME_SPORT_STATE = "gameSportState";

function initialQuery(time: [number, number]): Query {
  const fallback = { startTime: time[0], endTime: time[1], gameType: null, gameDevice: "2" };
  try {
    if (sessionStorage.getItem(BACK_FLAG)) {
      const saved = JSON.parse(localStorage.getItem(LocalKey.GameHistoryQuery) ?? "null") as Query | null;
      if (saved) return { startTime: saved.startTime, endTime: saved.endTime, gameType: saved.gameType, gameDevice: "2" };
    }
  } catch {}
  return fallback;
}

/** 筛选弹窗内容：打开时挂载，用当前条件初始化待选时间，点确认后才生效 */
function FilterPanel({ query, options, onSubmit }: { query: Query; options: ReturnType<typeof timeOptions>; onSubmit: (q: Query) => void }) {
  const range = useDraftRange([query.startTime, query.endTime], options);
  // h5 把 gameType 数值直接存进 selectGame（取不到 label / value），所以每次打开都显示“Vui lòng chọn”，保持一致
  const [selectGame, setSelectGame] = useState<GameOption | undefined>();
  const [showDate, setShowDate] = useState(false);
  const [showGame, setShowGame] = useState(false);

  const reset = () => {
    setSelectGame(undefined);
    range.setRange(options[0].time);
    setShowDate(false);
    setShowGame(false);
  };

  return (
    <div className={styles.popupContent}>
      <span className={styles.title}>Hệ thống hỗ trợ kiểm tra lịch sử cược đến 60 ngày</span>
      <span className={styles.content}>
        <p className={styles.tips}>Thời gian đặt cược</p>
        <div className={styles.selectDown}>
          <span className={styles.defaultTxt} onClick={() => setShowDate((v) => !v)}>
            <p>{range.label ?? "Vui lòng chọn"}</p>
            <img className={`${styles.down} ${showDate ? styles.up : ""}`} src={downArrow.src} alt="" />
          </span>
          {showDate && (
            <span className={styles.dataPanel}>
              <ul className={styles.dateList}>
                {options.map((el) => (
                  <li className={`${styles.dateItem} ${range.label === el.txt ? styles.active : ""}`} key={el.id} onClick={() => range.setRange(el.time)}>
                    {el.txt}
                  </li>
                ))}
                <DateRangeInputs range={range} endMin={twoMonthsAgo()} classes={styles} />
              </ul>
            </span>
          )}
        </div>
        <p className={styles.tips}>Trò chơi</p>
        <div className={styles.selectDown}>
          <span className={styles.defaultTxt} onClick={() => setShowGame((v) => !v)}>
            <p>{selectGame?.label ?? "Vui lòng chọn"}</p>
            <img className={`${styles.down} ${showGame ? styles.up : ""}`} src={downArrow.src} alt="" />
          </span>
          {showGame && (
            <span className={styles.dataPanel} style={{ height: h5px(384) }}>
              <ul className={styles.gameNames}>
                {GAME_CONFIG.map((el) => (
                  <li
                    className={styles.nameItem}
                    key={String(el.value)}
                    onClick={() => {
                      setShowGame(false);
                      setSelectGame(el);
                    }}
                  >
                    {el.label.toLowerCase()}
                  </li>
                ))}
              </ul>
            </span>
          )}
        </div>
      </span>
      <span className={styles.bottom}>
        <SubmitButton text="XÁC NHẬN" onClick={() => onSubmit({ startTime: range.start, endTime: range.end, gameType: selectGame?.value, gameDevice: "2" })} />
        <CancelButton text="ĐẶT LẠI" onClick={reset} />
      </span>
    </div>
  );
}

const NO_BETS: GameBetSum[] = [];

/** 游戏注单（SẢNH GAME）：按游戏汇总的投注统计，点进 /gameSport 看明细，对应 h5 notes/component/gameHistory */
export function GameHistory() {
  const router = useRouter();
  const [options] = useState(timeOptions);
  const [query, setQuery] = useState<Query>(() => initialQuery(options[0].time));

  // 筛选条件变化时重新统计；新条件的结果回来之前继续显示上一次的统计。
  // 新条件请求失败时显示空（改用 useQuery 之前会一直显示上一个条件的统计，那是别的条件的数据）
  const {
    data: gameBetList = NO_BETS,
    isFetching: isLoading,
    refetch,
  } = useQuery({
    queryKey: ["notes", "game-bet-total", query],
    queryFn: async () => {
      const { code, data } = await getGameBetTotal(query);
      // 接口返回业务失败时抛出，保留这个条件上一次的统计
      if (code || !data) throw new Error(`游戏注单统计接口返回 code ${code}`);
      return data;
    },
    placeholderData: keepPreviousData,
  });
  const sumData = useMemo(
    () =>
      gameBetList === NO_BETS
        ? undefined
        : gameBetList.reduce(
            (acc, el) => ({
              betAmountSum: acc.betAmountSum + el.betAmountSum,
              betValidSum: acc.betValidSum + el.betValidSum,
              bettingTimes: acc.bettingTimes + el.bettingTimes,
              totalWinSum: acc.totalWinSum + el.totalWinSum,
            }),
            { betAmountSum: 0, betValidSum: 0, bettingTimes: 0, totalWinSum: 0 },
          ),
    [gameBetList],
  );

  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    sessionStorage.removeItem(BACK_FLAG);
  }, []);

  const handleDetail = (item: GameBetSum) => {
    const { startTime: s, endTime: e } = query;
    localStorage.setItem(LocalKey.GameHistoryQuery, JSON.stringify(query));
    sessionStorage.setItem(GAME_SPORT_STATE, JSON.stringify({ item, timeArr: [s, e] }));
    router.push("/gameSport");
  };

  return (
    <div className={styles.gameHistory}>
      <div className={styles.gameHeader}>
        <div className={styles.gameCount}>
          <span className={styles.leftArea}>
            <p>Tiền đặt cược: {formatFloat(sumData?.betAmountSum)}</p>
            <p>Doanh thu cược: {formatFloat(sumData?.betValidSum)}</p>
            <p>
              Thắng/Thua: <WinLost className={styles.txt} winLost={sumData?.totalWinSum} />
            </p>
            <p>Tổng đơn: {sumData?.bettingTimes ?? 0}</p>
          </span>
          <span className={styles.rightArea} onClick={() => setFilterOpen(true)}>
            <FilterIcon className={styles.icon} />
          </span>
        </div>
      </div>
      {isLoading && (
        <div className={styles.loading}>
          <Spin />
        </div>
      )}

      {gameBetList.length > 0 ? (
        <ul className={styles.gameList}>
          {gameBetList.map((item, index) => (
            <li className={styles.item} onClick={() => handleDetail(item)} key={index}>
              {item.casinoGameLogo !== "" ? (
                <img className={styles.itemImage} src={fileUrl(item.casinoGameLogo)} alt="" />
              ) : (
                <div style={{ background: "white" }} className={styles.itemImage} />
              )}
              <div className={styles.itemTitle}>
                <span className={styles.titleTop}>{item.casinoGameName || item.platform}</span>
                <span className={styles.titleBottom}>Tiền đặt cược:</span>
                <span className={styles.titleBottom}>{formatFloat(item.betAmountSum)}</span>
              </div>
              <div className={`${styles.itemTitle} ${styles.lastTitle}`}>
                <WinLost className={styles.total} winLost={item.totalWinSum} />
                <div className={styles.quantity}>{item.bettingTimes} đơn</div>
              </div>
            </li>
          ))}
          <li className={styles.last}>
            {/* 统计接口不分页，h5 这里始终显示“没有更多” */}
            <ListFooter noMore />
          </li>
        </ul>
      ) : (
        <div className={styles.noData}>
          <img className={styles.noDataImg} src={manageImg.src} alt="" />
          <p>Không có dữ liệu đặt cược</p>
          <LinkButton href="/games" text="CƯỢC NGAY" width={297} />
        </div>
      )}

      <CenterAlert onClose={() => setFilterOpen(false)} visible={filterOpen}>
        <FilterPanel
          query={query}
          options={options}
          onSubmit={(q) => {
            setFilterOpen(false);
            // 条件没变时再点确认也重新统计一次（与 h5 一致）
            if (hashKey([q]) === hashKey([query])) void refetch();
            setQuery(q);
          }}
        />
      </CenterAlert>
    </div>
  );
}
