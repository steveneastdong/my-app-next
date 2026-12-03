"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import defaultSport from "@/assets/h5/common/img/defaultSport.png";
import iconCs from "@/assets/h5/common/svg/icon-cs.svg";
import betRecordBg from "@/assets/h5/sports/notes/betRecordBg.jpg";
import goBackImg from "@/assets/h5/sports/notes/goBack.svg";
import { showServiceHelp } from "@/features/shell/service-help";
import { sportImg } from "@/features/sports/constants";
import { getGameBetList } from "./api";
import { CopyText, LoadMore } from "./common";
import { Spin, WinLost } from "./filter-kit";
import { BACK_FLAG, GAME_SPORT_STATE } from "./game-history";
import type { GameBetSum, GameRecord } from "./types";
import { formatDate, formatFloat, GAME_STATUS_IMG, STATUS_2Q_IMG } from "./utils";
import notesStyles from "./notes.module.scss";
import styles from "./game-sport.module.scss";

const INFO_LIST: { id: number; key: "" | "betAmount" | "validAmount" | "payoutAmount" | "betTime" | "payoutTime"; txt: string }[] = [
  { id: 1, key: "", txt: "" },
  { id: 2, key: "betAmount", txt: "Tiền cược" },
  { id: 3, key: "validAmount", txt: "Cược hợp lệ" },
  { id: 4, key: "payoutAmount", txt: "Thanh toán" },
  { id: 5, key: "betTime", txt: "Thời gian đặt cược" },
  { id: 6, key: "payoutTime", txt: "Thời gian trả thưởng" },
];

/** 三方游戏（电子、棋牌、捕鱼、视讯、彩票，以及非 2Q 的体育），1 电子 2 棋牌 3 捕鱼 4 视讯 5 体育 6 彩票 */
const isOnlineGame = (game: GameRecord) => (game.gameType === 5 && game.casinoName !== "2Q") || [1, 2, 3, 4, 6].includes(game.gameType);

/** 注单状态图：三方游戏已结算且输赢为 0 时显示“和” */
function statusImg(game: GameRecord) {
  if (game.gameType === 5 && game.casinoName === "2Q") return STATUS_2Q_IMG[game.betStatus];
  if (isOnlineGame(game)) return GAME_STATUS_IMG[![0, 3].includes(game.betStatus) && game.winLossAmount === 0 ? 4 : game.betStatus];
  return STATUS_2Q_IMG[game.betStatus];
}

/** 下注 / 派奖时间，与 h5 dayjs 一致：没有值时为当前时间，null 或无法解析时为 “Invalid Date” */
function timeText(v: string | number | null | undefined) {
  if (v === undefined) return formatDate(Date.now(), true);
  if (v === null) return "Invalid Date";
  // “YYYY-MM-DD HH:mm:ss” 在部分 iOS 上 new Date 解析不了，换成 T 分隔
  const t = typeof v === "string" && /^\d{4}-\d{2}-\d{2} /.test(v) ? v.replace(" ", "T") : v;
  return Number.isNaN(new Date(t).getTime()) ? "Invalid Date" : formatDate(t, true);
}

const startOfToday = () => new Date().setHours(0, 0, 0, 0);
const endOfToday = () => new Date().setHours(23, 59, 59, 999);

type PageState = { item: GameBetSum; timeArr: [number | null, number | null] };

function readState(): PageState | null {
  try {
    return JSON.parse(sessionStorage.getItem(GAME_SPORT_STATE) ?? "null");
  } catch {
    return null;
  }
}

/** 某个游戏的注单明细，对应 h5 notes/component/gameHistory/gameSport */
export function GameSportView({ sports }: { sports: Record<string, string> }) {
  const router = useRouter();
  const [state] = useState(readState);
  const sumData = state?.item;
  const [list, setList] = useState<GameRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(10);
  const [isLoading, setIsLoading] = useState(false);

  const fetchPage = useCallback(
    async (p: number) => {
      if (!state) return;
      const { item, timeArr } = state;
      if (p === 1) setIsLoading(true);
      try {
        const { code, data } = await getGameBetList({
          data: { startTime: timeArr[0] ?? startOfToday(), endTime: timeArr[1] ?? endOfToday(), casinoName: item.platform, gameType: item.gameType },
          current: p,
          size: 20,
        });
        if (code || !data) return;
        setTotalPage(data.pages);
        setPage(data.current);
        setList((last) => (p === 1 ? data.list : [...last, ...data.list]));
      } catch {
        // 请求失败保持原列表
      } finally {
        setIsLoading(false);
      }
    },
    [state],
  );

  useEffect(() => {
    // h5 靠路由 state 进入，没有数据（如直接打开地址）时回到游戏注单
    if (!state) {
      router.replace("/notes/game");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 进入页面拉第一页
    void fetchPage(1);
  }, [state, fetchPage, router]);

  const goBack = () => {
    sessionStorage.setItem(BACK_FLAG, "1");
    router.push("/notes/game");
  };

  const sportName = (sid: string) => (Number(sid) === 16 ? "Bida" : sports[sid]);

  return (
    <div className={styles.detailList}>
      <img className={styles.betImg} src={betRecordBg.src} alt="" />
      <div className={notesStyles.navBarTitle}>
        <div className={notesStyles.leftBtnWrap}>
          <img className={styles.backIcon} src={goBackImg.src} alt="back" onClick={goBack} />
        </div>
        <div className={notesStyles.titleCon}>
          <span className={notesStyles.inActive}>{sumData?.casinoGameName}</span>
        </div>
        <div className={notesStyles.customer} onClick={showServiceHelp}>
          <img src={iconCs.src} alt="Chăm sóc khách hàng" />
        </div>
      </div>
      <div className={styles.detailContent}>
        <div className={styles.gameHeader}>
          <div className={styles.gameCount}>
            <span className={styles.leftArea}>
              <span>
                <p>Tiền đặt cược: {formatFloat(sumData?.betAmountSum)}</p>
                <p>Doanh thu cược: {formatFloat(sumData?.betValidSum)}</p>
                <p>
                  Thắng/Thua: <WinLost className={styles.txt} winLost={sumData?.totalWinSum} />
                </p>
                <p>Tổng đơn: {sumData?.bettingTimes ?? 0}</p>
              </span>
            </span>
          </div>
        </div>
        {isLoading && (
          <div className={styles.loading}>
            <Spin />
          </div>
        )}
        {list.length > 0 && (
          <ul className={styles.listCon}>
            {list.map((game, index) => {
              const online = isOnlineGame(game);
              const img = statusImg(game);
              const orderId = game.betId ?? game.globalId;
              return (
                <li key={index} className={styles.item}>
                  <div className={styles.header}>
                    <span className={styles.gameTitle}>
                      {!online && <img className={styles.icon} src={sportImg(Number(game.gameCode)) ?? defaultSport.src} alt="" />}
                      <span className={styles.mainTitle}>{online ? game.gameName : sportName(game.gameCode)}</span>
                    </span>
                    <WinLost className={styles.winLost} winLost={game.winLossAmount} />
                  </div>
                  <div className={styles.contentStyle}>
                    {INFO_LIST.map((el) => (
                      <span className={styles.contentItem} key={el.id}>
                        <p className={styles.valueLabel}>{el.txt}</p>
                        {el.key ? (
                          <p className={styles.valueLabel}>
                            {el.key === "betTime" || el.key === "payoutTime" ? timeText(game[el.key]) : formatFloat(game[el.key])}
                          </p>
                        ) : (
                          <p className={styles.valueLabel}>
                            <i className={styles.success}>Đã thanh toán</i>
                          </p>
                        )}
                      </span>
                    ))}
                  </div>
                  <div className={styles.footer}>
                    <CopyText title="Mã đơn cược" content={orderId} showTxt={orderId} />
                    {img && <img className={styles.statusIcon} src={img.src} alt="" />}
                  </div>
                </li>
              );
            })}
            <span className={styles.loadMore}>
              <LoadMore hasMore={page < totalPage} loadMore={() => fetchPage(page + 1)} />
            </span>
          </ul>
        )}
      </div>
    </div>
  );
}
