import Decimal from "decimal.js-light";
import cancelImg from "@/assets/h5/sports/notes/res/cancel.png";
import lateImg from "@/assets/h5/sports/notes/res/late.png";
import loseImg from "@/assets/h5/sports/notes/res/lose.png";
import halfWinImg from "@/assets/h5/sports/notes/res/thang-nua.png";
import halfLoseImg from "@/assets/h5/sports/notes/res/thua-nua.png";
import tieImg from "@/assets/h5/sports/notes/res/tie.png";
import winImg from "@/assets/h5/sports/notes/res/win.png";
import { formatFloat } from "@/domain/sports/odds";
import type { CashOutPrice, OrderList } from "./types";

export { formatFloat };

const pad = (n: number) => String(n).padStart(2, "0");

/** DD-MM-YYYY (HH:mm)，withSeconds 时为 DD-MM-YYYY HH:mm:ss（浏览器本地时区），对应 h5 utils formatDate */
export function formatDate(time: number | string, withSeconds = false) {
  const d = new Date(time);
  const date = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  return withSeconds ? `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` : `${date} (${pad(d.getHours())}:${pad(d.getMinutes())})`;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

/** start 天前的 0 点到 end 天前的 24 点，对应 h5 timeSpace */
export function timeSpace(start: number, end: number): [number, number] {
  const now = new Date();
  return [startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - start)), endOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - end))];
}

/** months 个月前的 0 点到今天 24 点，对应 h5 timeSpaceByMonth */
export function timeSpaceByMonth(months: number): [number, number] {
  const now = new Date();
  return [startOfDay(new Date(now.getFullYear(), now.getMonth() - months, now.getDate())), endOfDay(now)];
}

/** 时间筛选项，对应 h5 useNotes selectList（用时再算，避免跨天后过期） */
export const timeOptions = () => [
  { id: 1, txt: "Hôm nay", time: timeSpace(0, 0) },
  { id: 2, txt: "Hôm qua", time: timeSpace(1, 1) },
  { id: 3, txt: "7 ngày trước", time: timeSpace(6, 0) },
  { id: 4, txt: "1 tháng trước", time: timeSpaceByMonth(1) },
  { id: 5, txt: "2 tháng trước", time: timeSpaceByMonth(2) },
];

/** 复制到剪贴板，对应 h5 copyToClipboard（不依赖 https） */
export function copyToClipboard(text: string | number) {
  const area = document.createElement("textarea");
  area.value = String(text);
  Object.assign(area.style, { position: "fixed", opacity: "0", left: "-999999px", top: "-999999px" });
  document.body.appendChild(area);
  area.focus();
  area.select();
  try {
    document.execCommand("copy");
  } finally {
    area.remove();
  }
}

/** 注单状态，对应 h5 BetStatusTxt */
export const BET_STATUS_TXT: Record<number, string> = {
  [-1]: "Đợi xác nhận",
  0: "Chưa xác nhận",
  1: "Đang xác nhận",
  2: "Đã từ chối",
  3: "Đã hủy",
  4: "Đã xác nhận",
  5: "Đã thanh toán",
};

/** 赛事分组名，对应 h5 MarketType */
export const MARKET_TYPE: Record<number, string> = {
  1: "Trực tiếp",
  2: "Cược xiên",
  3: "Hôm nay",
  4: "Cược sớm",
  7: "Đội vô địch",
  100: "EURO",
  101: "COPA",
  102: "Thế Vận Hội",
  103: "World Cup",
};

/** 盘口类型名，对应 h5 Plate */
export const PLATE: Record<number, string> = { 1: "Kèo Châu Âu", 2: "Kèo Hồng Kông", 3: "Kèo Mã Lai", 4: "Kèo Inđô" };

/** 串关子单结果，对应 h5 SettleResult */
export const SETTLE_RESULT: Record<number, string> = { 0: "Hòa", 1: "Thắng", 2: "Thua", 3: "Thắng nửa", 4: "Thua nửa", 5: "Đã hủy" };

/** 结果颜色，对应 h5 ResultColorMap */
export const RESULT_COLOR: Record<number, string> = {
  [-2]: "var(--color-red-2q)",
  [-1]: "var(--color-red-2q)",
  0: "var(--color-blue-2q)",
  1: "var(--color-green-2q)",
  2: "var(--color-red-2q)",
  3: "var(--color-green-2q)",
  4: "var(--color-red-2q)",
  5: "var(--color-red-2q)",
  6: "var(--color-red-2q)",
};

/** 输赢金额颜色：true 赢（绿）false 输（红），对应 h5 winLostColor */
export const winLostColor = (win: boolean) => (win ? "var(--color-green-2q)" : "var(--color-red-2q)");

/** 体育注单结果图（0 和、1 赢、2 输、3 赢半、4 输半、99 取消），对应 h5 resultImg */
export const RESULT_IMG: Record<number, { src: string }> = { 0: tieImg, 1: winImg, 2: loseImg, 3: halfWinImg, 4: halfLoseImg, 99: cancelImg };

/** 游戏注单状态图（0 未结算、1 赢、2 输、3 取消、4 和），对应 h5 betStatusImg */
export const GAME_STATUS_IMG: Record<number, { src: string }> = { 0: lateImg, 1: winImg, 2: loseImg, 3: cancelImg, 4: tieImg };

/** 2Q 体育游戏注单状态图（1 赢、2 输、3 撤单、4 和），对应 h5 betStatus2Q */
export const STATUS_2Q_IMG: Record<number, { src: string }> = { 1: winImg, 2: loseImg, 3: cancelImg, 4: tieImg };

// ---- 提前结算金额计算，对应 h5 hooks/useNotes ----

/** 马来盘 / 印尼盘的负赔率：投注额和返还要按赔率绝对值换算 */
const negativeOdds = (order: OrderList) => {
  const odds = order.orderInfo[0]?.oddsValue ?? 0;
  return [3, 4].includes(order.oddsType) && odds < 0 ? Math.abs(odds) : null;
};

const round2 = (n: number) => Number(formatFloat(n));

/** 返还额，向下取两位 */
export const calculate = (betAmount: number, oddsValue: number) => Number(new Decimal(betAmount).times(oddsValue).toFixed(2, Decimal.ROUND_DOWN));

/** 剩余可提前结算的投注额（扣掉已提前结算的部分） */
export function calculateStake(betAmount: number, item: OrderList) {
  if (!item.cashOutPayoutAmount) return betAmount;
  return round2(betAmount - item.cashOutAmount);
}

/** 输入框里的金额 → 实际投注额 */
export function getRealBetAmount(order: OrderList, value: number | string) {
  const neg = negativeOdds(order);
  return round2(neg ? Number(value) * neg : Number(value));
}

/** 输入框里的返还 → 实际返还 */
export const getRealReFound = getRealBetAmount;

/** 实际投注额 → 输入框里的金额（默认取剩余投注额） */
export function getOriginalInputAmount(order: OrderList, value?: number) {
  const v = value ?? calculateStake(order.betAmount, order);
  const neg = negativeOdds(order);
  return round2(neg ? Number(v) / neg : Number(v));
}

/** 提前结算返还（展示用字符串），customAmount 为部分提前结算的金额 */
export function advanceSettlement(item: OrderList, price: CashOutPrice, customAmount = -1) {
  const amount = customAmount >= 0 ? customAmount : item.cashOutAmount > 0 ? new Decimal(item.betAmount).minus(item.cashOutAmount).toNumber() : item.betAmount;
  const total = new Decimal(amount).times(price.amt ?? 0).toNumber();
  const neg = negativeOdds(item);
  return formatFloat(customAmount === -1 && neg ? total / neg : total);
}

/** 返还 = 金额 × 单位返还 */
export const rebate = (value: number | string, amt: number | undefined) => formatFloat(Number(value) * (amt ?? 0));

/** 单关可赢额 */
export function singleWinAmount(order: OrderList) {
  const odds = order.orderInfo[0]?.oddsValue ?? 0;
  const left = new Decimal(order.betAmount).minus(order.cashOutAmount).toNumber();
  const neg = negativeOdds(order);
  if (neg) return left / neg;
  return calculate(left, order.oddsType === 1 ? odds - 1 : odds);
}

/** 串关可赢额（后端给的赔率） */
export const serverCrossWinAmount = (order: OrderList) =>
  formatFloat(new Decimal(order.betAmount).minus(order.cashOutAmount).times(order.odds).minus(order.betAmount).toNumber());

/** 串关返还（最大可赢 + 本金） */
export const returnCrossWinAmount = (order: OrderList) => new Decimal(order.maxWinAmount).add(order.betAmount).toNumber();

/** 单关返还额，对应 h5 returnCalculate */
export function returnCalculate(betAmount: number, order: OrderList) {
  const odds = order.orderInfo[0]?.oddsValue ?? 0;
  if ([3, 4].includes(order.oddsType) && odds < 0) return betAmount + betAmount * Math.abs(odds);
  return calculate(betAmount, [2, 3, 4].includes(order.oddsType) ? odds + 1 : odds);
}

/** 比赛名里的 “vs.” 统一成 “vs” */
export const matchTitle = (name: string) => name.replace("vs.", "vs");

/** 游戏类型筛选，对应 h5 gameConfig */
export const GAME_CONFIG: { value: number | null; label: string }[] = [
  { value: null, label: "Tất cả" },
  { value: 1, label: "Slot" },
  { value: 2, label: "Game Việt" },
  { value: 3, label: "Bắn cá" },
  { value: 4, label: "Casino" },
  { value: 5, label: "Thể thao" },
  { value: 6, label: "Xổ số" },
];

/** 已结算注单的状态筛选，对应 h5 betStatusConfig */
export const BET_STATUS_CONFIG: { value: number | null; label: string }[] = [
  { value: null, label: "Tất cả" },
  { value: 5, label: "Đã thanh toán" },
  { value: 3, label: "Đã hủy" },
  { value: 2, label: "Đã từ chối" },
];

/** 结算结果（winloseStatus）：3 赢半、4 输半 的图片更宽，对应 h5 BetResult */
export const HALF_RESULTS = [3, 4];
