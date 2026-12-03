"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import downArrow from "@/assets/h5/sports/notes/downArrow.svg";
import manageImg from "@/assets/h5/sports/notes/manage.svg";
import { fileUrl } from "@/lib/h5/files";
import { getGameBetTotal } from "./api";
import { CancelButton, CenterAlert, h5px, LoadMore, SubmitButton } from "./common";
import { DatePicker, dateRangeLabel, FilterIcon, formatDay, Spin, twoMonthsAgo, WinLost } from "./filter-kit";
import type { GameBetSum } from "./types";
import { formatFloat, GAME_CONFIG, timeOptions } from "./utils";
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
      const saved = JSON.parse(localStorage.getItem("betHistory") ?? "null") as Query | null;
      if (saved) return { startTime: saved.startTime, endTime: saved.endTime, gameType: saved.gameType, gameDevice: "2" };
    }
  } catch {}
  return fallback;
}

/** 游戏注单（SẢNH GAME）：按游戏汇总的投注统计，点进 /gameSport 看明细，对应 h5 notes/component/gameHistory */
export function GameHistory() {
  const router = useRouter();
  const [options] = useState(timeOptions);
  const [query, setQuery] = useState<Query>(() => initialQuery(options[0].time));
  const queryRef = useRef(query);

  const [gameBetList, setGameBetList] = useState<GameBetSum[]>([]);
  const [sumData, setSumData] = useState<Pick<GameBetSum, "betAmountSum" | "betValidSum" | "bettingTimes" | "totalWinSum">>();
  const [isLoading, setIsLoading] = useState(false);

  // 筛选弹窗里的临时选择
  const [visible, setVisible] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [showGame, setShowGame] = useState(false);
  const [selectGame, setSelectGame] = useState<GameOption | undefined>();
  const [startTime, setStartTime] = useState(options[0].time[0]);
  const [endTime, setEndTime] = useState(options[0].time[1]);
  const [startPicker, setStartPicker] = useState(false);
  const [endPicker, setEndPicker] = useState(false);

  useEffect(() => {
    sessionStorage.removeItem(BACK_FLAG);
  }, []);

  useEffect(() => {
    let cancelled = false;
    queryRef.current = query;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 筛选条件变化时重新统计
    setIsLoading(true);
    getGameBetTotal(query)
      .then(({ code, data }) => {
        if (cancelled || code || !data) return;
        const sum = data.reduce(
          (acc, el) => ({
            betAmountSum: acc.betAmountSum + el.betAmountSum,
            betValidSum: acc.betValidSum + el.betValidSum,
            bettingTimes: acc.bettingTimes + el.bettingTimes,
            totalWinSum: acc.totalWinSum + el.totalWinSum,
          }),
          { betAmountSum: 0, betValidSum: 0, bettingTimes: 0, totalWinSum: 0 },
        );
        setGameBetList(data);
        setSumData(sum);
      })
      .catch(() => {})
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query]);

  const dateLabel = dateRangeLabel(startTime, endTime, options);

  const handleFilter = () => {
    setStartTime(query.startTime);
    setEndTime(query.endTime);
    // h5 这里把 gameType 数值直接存进 selectGame（取不到 label / value），所以每次打开都显示“Vui lòng chọn”，保持一致
    setSelectGame(undefined);
    setVisible(true);
  };

  const handleSubmit = () => {
    setShowDate(false);
    setShowGame(false);
    setVisible(false);
    setQuery({ startTime, endTime, gameType: selectGame?.value, gameDevice: "2" });
  };

  const handleCancel = () => {
    setSelectGame(undefined);
    setStartTime(options[0].time[0]);
    setEndTime(options[0].time[1]);
    setShowDate(false);
    setShowGame(false);
  };

  const handleDetail = (item: GameBetSum) => {
    const { startTime: s, endTime: e } = queryRef.current;
    localStorage.setItem("betHistory", JSON.stringify(queryRef.current));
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
          <span className={styles.rightArea} onClick={handleFilter}>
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
            <LoadMore hasMore={false} loadMore={async () => {}} />
          </li>
        </ul>
      ) : (
        <div className={styles.noData}>
          <img className={styles.noDataImg} src={manageImg.src} alt="" />
          <p>Không có dữ liệu đặt cược</p>
          <SubmitButton text="CƯỢC NGAY" width={297} onClick={() => router.push("/games")} />
        </div>
      )}

      <CenterAlert onClose={() => setVisible(false)} visible={visible}>
        <div className={styles.popupContent}>
          <span className={styles.title}>Hệ thống hỗ trợ kiểm tra lịch sử cược đến 60 ngày</span>
          <span className={styles.content}>
            <p className={styles.tips}>Thời gian đặt cược</p>
            <div className={styles.selectDown}>
              <span className={styles.defaultTxt} onClick={() => setShowDate((v) => !v)}>
                <p>{dateLabel ?? "Vui lòng chọn"}</p>
                <img className={`${styles.down} ${showDate ? styles.up : ""}`} src={downArrow.src} alt="" />
              </span>
              {showDate && (
                <span className={styles.dataPanel}>
                  <ul className={styles.dateList}>
                    {options.map((el) => (
                      <li
                        className={`${styles.dateItem} ${dateLabel === el.txt ? styles.active : ""}`}
                        key={el.id}
                        onClick={() => {
                          setStartTime(el.time[0]);
                          setEndTime(el.time[1]);
                        }}
                      >
                        {el.txt}
                      </li>
                    ))}
                    <div className={styles.selectTime}>
                      <div className={styles.selecTimeItem} onClick={() => setStartPicker(true)}>
                        {formatDay(startTime)}
                      </div>
                      <div className={styles.selecTimeLine}>-</div>
                      <div className={styles.selecTimeItem} onClick={() => setEndPicker(true)}>
                        {formatDay(endTime)}
                      </div>
                    </div>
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
            <SubmitButton text="XÁC NHẬN" onClick={handleSubmit} />
            <CancelButton text="ĐẶT LẠI" onClick={handleCancel} />
          </span>
        </div>
      </CenterAlert>

      <DatePicker
        title="Chọn thời gian"
        max={new Date()}
        min={twoMonthsAgo()}
        value={startTime}
        visible={startPicker}
        onClose={() => setStartPicker(false)}
        onConfirm={(date) => setStartTime(date.getTime())}
      />
      <DatePicker
        title="Chọn thời gian"
        max={new Date()}
        min={twoMonthsAgo()}
        value={endTime}
        visible={endPicker}
        onClose={() => setEndPicker(false)}
        onConfirm={(date) => setEndTime(new Date(date).setHours(23, 59, 59, 999))}
      />
    </div>
  );
}
