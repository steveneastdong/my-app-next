"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import defaultSport from "@/assets/h5/common/img/defaultSport.png";
import detailSvg from "@/assets/h5/common/svg/detail.svg";
import downArrow from "@/assets/h5/sports/notes/downArrow.svg";
import moreImg from "@/assets/h5/sports/notes/more.svg";
import tipsImg from "@/assets/h5/sports/notes/tips.png";
import { sportImg } from "@/features/sports/constants";
import { getLanguageFile, getMatchResultInfo, getOrderList } from "./api";
import { CancelButton, CenterAlert, CopyText, h5px, LoadMore, NoData, SubmitButton } from "./common";
import { DatePicker, dateRangeLabel, FilterIcon, formatDay, Spin, twoMonthsAgo } from "./filter-kit";
import type { MatchResultNsg, OrderInfo, OrderList, OrderStat } from "./types";
import {
  BET_STATUS_CONFIG,
  BET_STATUS_TXT,
  formatDate,
  formatFloat,
  HALF_RESULTS,
  MARKET_TYPE,
  matchTitle,
  PLATE,
  RESULT_COLOR,
  RESULT_IMG,
  SETTLE_RESULT,
  timeOptions,
  winLostColor,
} from "./utils";
import styles from "./settled.module.scss";

// ---- 赛果详情，对应 h5 settle/resConfigData ----

/** 各运动在赛果弹窗里显示的阶段：[阶段 pe, 比分类型 tyg, 固定标题] */
const RES_CONFIG = new Map<number, [number, number, string?][]>([
  [1, [[1002, 5], [1003, 5], [1001, 5, "Toàn Trận"]]],
  [3, [[3005, 5], [3006, 5], [3007, 5], [3008, 5], [3003, 5], [3004, 5], [3001, 5, "Toàn Trận"]]],
  [15, [[15002, 5559], [15003, 5559], [15004, 5559], [15005, 5559], [15006, 5559], [15007, 5559], [15008, 5559], [15001, 5559, "Tổng Điểm"], [15001, 5, "Toàn Trận"]]],
  [5, [[5002, 5556, "Set 1"], [5003, 5556], [5004, 5556], [5005, 5556], [5006, 5556], [5001, 5556, "Tổng Điểm"], [5001, 5, "Toàn Trận"]]],
  [13, [[13002, 5556], [13003, 5556], [13004, 5556], [13005, 5556], [13006, 5556], [13001, 5556, "Tổng Điểm"], [13001, 5, "Toàn Trận"]]],
  [47, [[47002, 5559], [47003, 5559], [47004, 5559], [47005, 5559], [47006, 5559], [47001, 5559, "Tổng Điểm"], [47001, 5, "Toàn Trận"]]],
  [7, [[7004, 5], [7005, 5], [7006, 5], [7007, 5], [7008, 5], [7009, 5], [7010, 5], [7011, 5], [7012, 5], [7001, 15, "Hit"], [7001, 5, "Toàn Trận"]]],
  [16, [...Array.from({ length: 35 }, (_, i): [number, number] => [16002 + i, 12]), [16001, 5, "Toàn Trận"]]],
  [51, [[51002, 5556], [51003, 5556], [51004, 5556], [51005, 5556], [51006, 5556], [51001, 5556, "Tổng Điểm"], [51001, 5, "Toàn Trận"]]],
  [2, [[2003, 5], [2004, 5], [2005, 5], [2001, 5, "Toàn Trận"]]],
  [4, [[4003, 5], [4004, 5], [4001, 5, "Toàn Trận"]]],
  [8, [[8003, 5], [8004, 5], [8001, 5, "Toàn Trận"]]],
  [177, [[177002, 5], [177003, 5], [177001, 5, "Toàn Trận"]]],
  [6, [[6005, 5], [6006, 5], [6007, 5], [6008, 5], [6003, 5, "Nửa Trận Đầu"], [6001, 5, "Toàn Trận"]]],
  [178, [[178005, 5], [178006, 5], [178007, 5], [178008, 5], [178003, 5], [178001, 5, "Toàn Trận"], [178009, 5, "Toàn Trận(Gồm hiệp phụ)"]]],
]);

/** 拳击、综合格斗、板球、奥运、F1、高尔夫、水球不显示赛果详情 */
const showDetailIcon = (sportId: number) => ![19, 18, 14, 100, 92, 12, 24].includes(sportId);

const sportIcon = (sid: number) => sportImg(sid) ?? defaultSport.src;

type ResultRow = MatchResultNsg & { title?: string };

/** 赛果弹窗：点详情图标后拉取各阶段比分，对应 h5 settleSinglePanel / teamInfoItem 里的 showDetailFun */
function useMatchResult(sportId: number, matchName: string) {
  const [rows, setRows] = useState<ResultRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [periods, setPeriods] = useState<Record<string, string>>({});

  const open = async (matchId: number) => {
    setLoading(true);
    try {
      const [res, lang] = await Promise.all([getMatchResultInfo(matchId), getLanguageFile().catch(() => null)]);
      const config = RES_CONFIG.get(sportId);
      if (res.code === 0 && config) {
        if (lang?.period) setPeriods(lang.period);
        const nsg = res.data?.nsg ?? [];
        setRows(
          config.flatMap(([pe, tyg, title]) => {
            const found = nsg.find((el) => el.pe === pe && el.tyg === tyg);
            return found ? [{ ...found, title }] : [];
          }),
        );
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const popup = (
    <>
      <CenterAlert visible={!!rows} onClose={() => setRows(null)}>
        <div className={styles.detailContent}>
          <div className={styles.head}>KẾT QUẢ</div>
          <div className={styles.detailTitle}>
            <img className={styles.icon} src={sportIcon(sportId)} alt="" />
            <div className={styles.matchName}>{matchTitle(matchName)}</div>
          </div>
          <div className={styles.content}>
            <ul className={styles.resTable}>
              {rows?.map((el, index) => (
                <li className={styles.resItem} key={index}>
                  <div className={styles.resTitle}>{el.title ?? periods[el.pe]}</div>
                  <div className={styles.resContent}>{el.sc.join("-")}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CenterAlert>
      {loading && (
        <div className={styles.loadingMask}>
          <Spin size={48} primary />
        </div>
      )}
    </>
  );

  return { open, popup };
}

/** 拒单 / 取消原因弹窗 */
function CancelReason({ msg, onClose }: { msg: string | null; onClose: () => void }) {
  return (
    <CenterAlert visible={msg !== null} onClose={onClose}>
      <div className={styles.cancelContent}>
        <div className={styles.head}>CHI TIẾT</div>
        <div className={styles.content}>{msg}</div>
      </div>
    </CenterAlert>
  );
}

/** 提前结算明细弹窗 */
function CashOutInfo({ item, visible, onClose }: { item: OrderList; visible: boolean; onClose: () => void }) {
  return (
    <CenterAlert visible={visible} onClose={onClose}>
      <div className={styles.infoContent}>
        <ul className={styles.detail}>
          <li className={styles.item}>
            <p>Tiền cược thanh toán trước:</p>
            <p>{formatFloat(item.cashOutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền hoàn trả thanh toán trước:</p>
            <p>{formatFloat(item.cashOutPayoutAmount)}</p>
          </li>
          <li className={styles.item}>
            <p>Tiền cược ban đầu:</p>
            <p>{formatFloat(item.betAmount)}</p>
          </li>
        </ul>
      </div>
    </CenterAlert>
  );
}

/** 投注额 + 输赢（拒单 / 取消时不显示输赢） */
function Balance({ item }: { item: OrderList }) {
  const rejected = [2, 3].includes(item.betStatus);
  return (
    <div className={styles.balanceContent}>
      <div className={styles.contentItem}>
        <span className={styles.title}>Tiền cược</span>
        <span className={styles.amount}>{formatFloat(item.betAmount)}</span>
      </div>
      {rejected ? (
        <div className={styles.contentItem} />
      ) : (
        <div className={styles.contentItem}>
          <span className={styles.title}>Thắng/Thua</span>
          {item.winlossAmount === 0 ? (
            <span className={styles.amount}>{formatFloat(item.winlossAmount)}</span>
          ) : (
            <span className={styles.amount} style={{ color: winLostColor(item.winlossAmount > 0) }}>
              {item.winlossAmount > 0 ? "+" : ""}
              {formatFloat(item.winlossAmount)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** 结算结果图（赢 / 输 / 和 / 赢半 / 输半） */
function ResultImg({ status, className, halfClassName }: { status?: number; className: string; halfClassName: string }) {
  const img = status !== undefined ? RESULT_IMG[status] : undefined;
  if (!img) return null;
  return <img className={status !== undefined && HALF_RESULTS.includes(status) ? halfClassName : className} src={img.src} alt="" />;
}

// ---- 单关，对应 h5 settleSinglePanel + settleInfoItem ----

function SettleInfoItem({ item, onDetail }: { item: OrderInfo; onDetail: (eventId: number) => void }) {
  return (
    <li className={styles.infoItem}>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>
          <span>{MARKET_TYPE[item.market]} - </span>
          <span>{item.marketName}</span>
          {/* h5 这里取阶段名的写法有误，始终为空，保持一致 */}
          <span />
          {item.betScore && <span>({item.betScore})</span>}({PLATE[item.oddsType]})
        </span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>{item.tournamentName}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>Thời gian thi đấu: {formatDate(item.matchTime)}</span>
      </div>
      {item.settelScore && (
        <div className={styles.gameScore}>
          Kết quả: {item.settelScore}
          {showDetailIcon(item.sportId) && <img className={styles.icon} src={detailSvg.src} alt="" onClick={() => onDetail(Number(item.eventId))} />}
        </div>
      )}
    </li>
  );
}

function SettleSinglePanel({ item }: { item: OrderList }) {
  const { matchName, createTime, sportId } = item.orderInfo[0];
  const [showInfo, setShowInfo] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const result = useMatchResult(sportId, matchName);
  const rejected = [2, 3].includes(item.betStatus);

  return (
    <div className={styles.settleItem}>
      <div className={styles.orderTop}>
        <div className={styles.matchTitle}>
          <div className={styles.titleIcon} style={{ alignItems: matchName.length < 31 ? "center" : undefined }}>
            <img className={styles.icon} src={sportIcon(sportId)} alt="" />
            <div className={styles.matchName}>{matchTitle(matchName)}</div>
          </div>
          <div className={styles.status} style={{ color: rejected ? "#D40000" : undefined }}>
            {BET_STATUS_TXT[item.betStatus]}
            {rejected && (
              <img
                src={tipsImg.src}
                className={styles.tipIcon}
                alt=""
                onClick={() => setCancelMsg((item.betStatus === 2 ? item.rejectReasonStr : item.orderInfo[0].cancelReasonName) ?? "")}
              />
            )}
          </div>
        </div>
        <ul className={styles.infoCon}>
          {item.orderInfo.map((info, index) => (
            <SettleInfoItem key={index} item={info} onDetail={result.open} />
          ))}
          {!rejected && <ResultImg status={item.winloseStatus} className={styles.statusIcon} halfClassName={styles.halfStatusIcon} />}
        </ul>
      </div>

      <Balance item={item} />

      <div className={styles.betBtnArea}>
        <div className={`${styles.betInfo} ${item.cashOutCount > 0 ? styles.cashOutLine : ""}`}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <div className={styles.orderItem}>Thời gian đặt cược: {formatDate(createTime, true)}</div>
          {item.cashOutCount > 0 && (
            <div className={styles.cashOut} onClick={() => setShowInfo(true)}>
              <p>Chi tiết thanh toán trước</p>
              <img className={styles.more} src={moreImg.src} alt="" />
            </div>
          )}
        </div>
      </div>
      <CancelReason msg={cancelMsg} onClose={() => setCancelMsg(null)} />
      <CashOutInfo item={item} visible={showInfo} onClose={() => setShowInfo(false)} />
      {result.popup}
    </div>
  );
}

// ---- 串关，对应 h5 settleCollusionPanel + teamInfoItem ----

function TeamInfoItem({ item }: { item: OrderInfo }) {
  const result = useMatchResult(item.sportId, item.matchName);
  return (
    <li className={styles.teamInfo}>
      <span className={styles.mainTitle} style={{ alignItems: item.matchName.length < 50 ? "center" : undefined }}>
        <img className={styles.icon} src={sportIcon(item.sportId)} alt="" />
        <p>{matchTitle(item.matchName)}</p>
      </span>
      <div className={styles.subTitle}>
        <span className={styles.home}>{item.optionName}</span>
        <span className={styles.odds}>@{item.oddsValue}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>
          <span>
            {MARKET_TYPE[item.market]} - {item.marketName}
          </span>
          {/* h5 这里取阶段名的写法有误，始终为空，保持一致 */}
          <span />
          {item.betScore && <span>({item.betScore})</span>}({PLATE[item.oddsType]})
        </span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>{item.tournamentName}</span>
      </div>
      <div className={styles.subTitle}>
        <span className={styles.item}>Thời gian thi đấu: {formatDate(item.matchTime)}</span>
      </div>
      {item.settelScore && (
        <div className={styles.teamScore}>
          Kết Quả: {item.settelScore}
          {showDetailIcon(item.sportId) && <img className={styles.icon} src={detailSvg.src} alt="" onClick={() => result.open(item.matchId)} />}
        </div>
      )}
      <p className={styles.result} style={{ color: item.settleResult !== undefined ? RESULT_COLOR[item.settleResult] : undefined }}>
        {item.settleResult !== undefined ? SETTLE_RESULT[item.settleResult] : ""}
      </p>
      {result.popup}
    </li>
  );
}

function SettleCollusionPanel({ item }: { item: OrderList }) {
  const { createTime } = item.orderInfo[0];
  const [showInfo, setShowInfo] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const rejected = [2, 3].includes(item.betStatus);

  return (
    <div className={styles.collusionSettleItem}>
      <div className={styles.orderTop}>
        <div className={styles.colMatchTitle}>
          <div className={styles.titleTxt}>Cược xiên: {item.betType}</div>
          <div className={styles.colStatus} style={{ color: rejected ? "#D40000" : undefined }}>
            {BET_STATUS_TXT[item.betStatus]}
            {rejected && (
              <img
                src={tipsImg.src}
                className={styles.tipIcon}
                alt=""
                onClick={() => setCancelMsg((item.betStatus === 2 ? item.rejectReasonStr : item.orderInfo.find((el) => !!el.cancelReasonName)?.cancelReasonName) ?? "")}
              />
            )}
          </div>
        </div>
        <ul className={styles.collusionInfoCon}>
          {item.orderInfo.map((info, index) => (
            <TeamInfoItem item={info} key={index} />
          ))}
        </ul>
      </div>

      <Balance item={item} />

      <div className={styles.colBetBtnArea}>
        <div className={styles.betInfo}>
          <CopyText title="Mã đơn cược" content={item.orderNo} />
          <div className={styles.orderItem}>Thời gian đặt cược: {formatDate(createTime, true)}</div>
        </div>
        {!rejected && <ResultImg status={item.winloseStatus} className={styles.resImg} halfClassName={styles.halfResImg} />}
      </div>
      {item.cashOutCount > 0 && (
        <div className={styles.colCashOut} onClick={() => setShowInfo(true)}>
          <p>Chi tiết thanh toán trước</p>
          <img className={styles.more} src={moreImg.src} alt="" />
        </div>
      )}
      <CashOutInfo item={item} visible={showInfo} onClose={() => setShowInfo(false)} />
      <CancelReason msg={cancelMsg} onClose={() => setCancelMsg(null)} />
    </div>
  );
}

// ---- 列表 ----

type Query = { time: [number, number]; status: number | null | undefined };

/** 已结算注单列表 + 统计 + 筛选弹窗，对应 h5 notes/component/sports/settle */
export function Settled() {
  const [options] = useState(timeOptions);
  const [query, setQuery] = useState<Query>(() => ({ time: options[0].time, status: undefined }));
  const [list, setList] = useState<OrderList[]>([]);
  const [current, setCurrent] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [totalInfo, setTotalInfo] = useState<OrderStat | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  const reqId = useRef(0);

  // 筛选弹窗里的临时选择
  const [visible, setVisible] = useState(false);
  const [showSelect, setShowSelect] = useState(false);
  const [showState, setShowState] = useState(false);
  const [startTime, setStartTime] = useState(options[0].time[0]);
  const [endTime, setEndTime] = useState(options[0].time[1]);
  const [startPicker, setStartPicker] = useState(false);
  const [endPicker, setEndPicker] = useState(false);
  const [statusItem, setStatusItem] = useState<number | null | undefined>();
  const [curStateTxt, setCurStateTxt] = useState<string | undefined>();

  const fetchPage = useCallback(async (page: number, q: Query) => {
    const id = ++reqId.current;
    if (page === 1) setIsLoading(true);
    try {
      const res = await getOrderList({
        data: {
          currencyId: 1000,
          startTime: q.time[0],
          endTime: q.time[1],
          betStatus: q.status,
          isSettled: !q.status || q.status === 5 ? true : null,
        },
        current: page,
        size: 30,
      });
      if (id !== reqId.current || res.code || !res.data) return;
      const { list: rows, current: cur, sts, pages } = res.data;
      const filtered = (rows ?? []).filter((el) => el.orderInfo.length > 0);
      setList((last) => (cur === 1 ? filtered : [...last, ...filtered]));
      setTotalInfo(sts?.[0]);
      setTotalPage(pages);
      setCurrent(cur);
    } catch {
      // 请求失败保持原列表
    } finally {
      if (id === reqId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 筛选条件变化时重新拉第一页
    void fetchPage(1, query);
  }, [query, fetchPage]);

  const dateLabel = dateRangeLabel(startTime, endTime, options);

  const openFilter = () => {
    setStartTime(query.time[0]);
    setEndTime(query.time[1]);
    setVisible(true);
  };

  const closeFilter = () => {
    setVisible(false);
    setShowSelect(false);
    setCurStateTxt(undefined);
  };

  const handleSearch = () => {
    setVisible(false);
    setQuery({ time: [startTime, endTime], status: statusItem });
  };

  const handleReset = () => {
    setStatusItem(undefined);
    setCurStateTxt(undefined);
    setStartTime(options[0].time[0]);
    setEndTime(options[0].time[1]);
    setShowSelect(false);
    setShowState(false);
  };

  const pa = totalInfo?.pa;
  return (
    <div className={styles.settleCon}>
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
              <p style={{ color: pa !== undefined && pa > 0 ? "#00B31D" : pa === 0 ? undefined : "#D40000" }}>{formatFloat(pa ?? 0)}</p>
            </span>
          </span>
          <FilterIcon className={styles.calendar} onClick={openFilter} />
        </div>
      </div>

      <CenterAlert className={styles.selectPopup} visible={visible} onClose={closeFilter}>
        <div className={styles.myContent}>
          <p className={styles.title}>Hệ thống hỗ trợ kiểm tra lịch sử cược đến 60 ngày</p>
          <p className={styles.subTitle}>Thời gian đặt cược</p>
          <div className={`${styles.content} ${showSelect ? styles.contentActive : ""}`} style={{ marginBottom: 0 }}>
            <div className={styles.contentItem} onClick={() => setShowSelect((v) => !v)}>
              <span>{dateLabel ?? "Vui lòng chọn"}</span>
              <img className={`${styles.icon} ${showSelect ? styles.upIcon : ""}`} src={downArrow.src} alt="" />
            </div>
            {showSelect && (
              <div className={styles.selectArea}>
                {options.map((el) => (
                  <span
                    key={el.id}
                    className={`${styles.selectItem} ${dateLabel === el.txt ? styles.select : ""}`}
                    onClick={() => {
                      setStartTime(el.time[0]);
                      setEndTime(el.time[1]);
                    }}
                  >
                    {el.txt}
                  </span>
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
              </div>
            )}
          </div>
          <p className={styles.subTitle}>Trạng thái đơn cược</p>
          <div className={styles.content}>
            <div className={styles.contentItem} onClick={() => setShowState((v) => !v)}>
              <span>{curStateTxt ?? "Vui lòng chọn"}</span>
              <img className={`${styles.icon} ${showState ? styles.upIcon : ""}`} src={downArrow.src} alt="" />
            </div>
            {showState && (
              <span className={styles.dataPanel} style={{ height: h5px(254) }}>
                <ul className={styles.gameNames}>
                  {BET_STATUS_CONFIG.map((el) => (
                    <li
                      className={styles.nameItem}
                      key={String(el.value)}
                      onClick={() => {
                        setStatusItem(el.value);
                        setCurStateTxt(el.label);
                        setShowState(false);
                      }}
                    >
                      {el.label}
                    </li>
                  ))}
                </ul>
              </span>
            )}
          </div>
          <span className={styles.footer}>
            <SubmitButton text="XÁC NHẬN" onClick={handleSearch} />
            <CancelButton text="ĐẶT LẠI" onClick={handleReset} />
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
        min={new Date(new Date(startTime).setHours(0, 0, 0, 0))}
        value={endTime}
        visible={endPicker}
        onClose={() => setEndPicker(false)}
        onConfirm={(date) => setEndTime(new Date(date).setHours(23, 59, 59, 999))}
      />

      {isLoading && (
        <div className={styles.loading}>
          <Spin />
        </div>
      )}
      {list.length > 0 ? (
        <>
          <ul className={styles.listCon}>
            {list.map((row) => (row.seriesType === 0 ? <SettleSinglePanel key={row.orderNo} item={row} /> : <SettleCollusionPanel key={row.orderNo} item={row} />))}
          </ul>
          <span className={styles.loadMore}>
            <LoadMore hasMore={current < totalPage} loadMore={() => fetchPage(current + 1, query)} />
          </span>
        </>
      ) : (
        <NoData />
      )}
    </div>
  );
}
