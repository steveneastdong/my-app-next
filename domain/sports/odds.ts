/** 盘口类型，对应 h5 enums/sports/matchSettings 的 OddsTypeEnum */
export const OddsType = { Euro: 1, HongKong: 2, Malay: 3, Indo: 4 } as const;

export const ODDS_TYPE_NAME: Record<number, string> = {
  1: "Kèo Châu Âu",
  2: "Kèo Hồng Kông",
  3: "Kèo Mã Lai",
  4: "Kèo Inđô",
};

/** 投注单里的分组名，对应 h5 statisticalList 的 desViLowerCase */
const TYPE_TITLE: Record<number, string> = {
  1: "Trực tiếp",
  3: "Hôm nay",
  4: "Cược sớm",
  200: "Yêu thích",
  7: "Đội vô địch",
  2: "Cược xiên",
};
export const typeTitle = (type: number) => TYPE_TITLE[type] ?? "";

/**
 * 可赢金额，对应 h5 utils/matchOddsType 的 oddsOutcome：
 * 先把欧盘赔率换成港盘（减 1），马来 / 印尼盘按负赔率规则计算
 */
export function winAmount(odt: number | undefined, betAmount: string | number | undefined, odds: number) {
  const amount = Number(betAmount) || 0;
  const hk = odds - 1;
  if (odt === OddsType.Malay) return hk < 1 ? amount * hk : amount;
  if (odt === OddsType.Indo) return hk < 1 ? amount : amount * hk;
  return amount * hk;
}

/** 投注选项名：大小球或选项名已包含全称时只用选项名 */
export const optionName = (item: { mgNm?: string; nm: string; na: string }) =>
  item.mgNm === "Tài Xỉu" || item.nm.includes(item.na) ? item.nm : `${item.na} ${item.nm}`;

/** 秒数转 分:秒（分钟不补零），对应 h5 utils sec_to_time */
export function secToTime(sec: number) {
  if (!(sec > -1)) return "";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** 金额保留两位小数（四舍五入），不是数字时为空，对应 h5 formatFloat */
export function formatFloat(value: number | string | undefined | null) {
  const n = parseFloat(String(value));
  return Number.isNaN(n) ? "" : (Math.round(n * 100) / 100).toFixed(2);
}
