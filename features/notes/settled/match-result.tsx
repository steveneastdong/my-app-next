"use client";

import { createContext, use, useCallback, useState, type ReactNode } from "react";
import defaultSport from "@/assets/h5/common/img/defaultSport.png";
import detailSvg from "@/assets/h5/common/svg/detail.svg";
import { sportImg } from "@/domain/sports/constants";
import { getMatchResultInfo } from "../core/api";
import { CenterAlert } from "../shared/common";
import { Spin } from "../shared/filter-kit";
import { usePeriodName } from "../core/language";
import type { MatchResultNsg } from "../core/types";
import { matchTitle } from "../core/utils";
import styles from "./settled.module.scss";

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

export const sportIcon = (sid: number) => sportImg(sid) ?? defaultSport.src;

type ResultRow = MatchResultNsg & { title?: string };
type ResultTarget = { matchId: number; sportId: number; matchName: string };

/** 打开赛果弹窗，由列表外层的 MatchResultDialog 提供 */
const OpenMatchResult = createContext<(target: ResultTarget) => void>(() => {});

/**
 * 赛果弹窗：点详情图标后拉取各阶段比分，整个列表共用一个弹窗，对应 h5 settleSinglePanel / teamInfoItem 里的 showDetailFun。
 * 阶段名用页面传下来的语言表
 */
export function MatchResultDialog({ children }: { children: ReactNode }) {
  const periodName = usePeriodName();
  const [result, setResult] = useState<{ target: ResultTarget; rows: ResultRow[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const open = useCallback(async (target: ResultTarget) => {
    const config = RES_CONFIG.get(target.sportId);
    setLoading(true);
    try {
      const res = await getMatchResultInfo(target.matchId);
      if (res.code === 0 && config) {
        const nsg = res.data?.nsg ?? [];
        const rows = config.flatMap(([pe, tyg, title]) => {
          const found = nsg.find((el) => el.pe === pe && el.tyg === tyg);
          return found ? [{ ...found, title }] : [];
        });
        setResult({ target, rows });
      }
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <OpenMatchResult value={open}>
      {children}
      <CenterAlert visible={!!result} onClose={() => setResult(null)}>
        {result && (
          <div className={styles.detailContent}>
            <div className={styles.head}>KẾT QUẢ</div>
            <div className={styles.detailTitle}>
              <img className={styles.icon} src={sportIcon(result.target.sportId)} alt="" />
              <div className={styles.matchName}>{matchTitle(result.target.matchName)}</div>
            </div>
            <div className={styles.content}>
              <ul className={styles.resTable}>
                {result.rows.map((el, index) => (
                  <li className={styles.resItem} key={index}>
                    <div className={styles.resTitle}>{el.title ?? periodName(el.pe)}</div>
                    <div className={styles.resContent}>{el.sc.join("-")}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CenterAlert>
      {loading && (
        <div className={styles.loadingMask}>
          <Spin size={48} primary />
        </div>
      )}
    </OpenMatchResult>
  );
}

/** 赛果详情图标 */
export function ResultDetailIcon({ target }: { target: ResultTarget }) {
  const open = use(OpenMatchResult);
  if (!showDetailIcon(target.sportId)) return null;
  return <img className={styles.icon} src={detailSvg.src} alt="" onClick={() => open(target)} />;
}
