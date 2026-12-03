import { SportId } from "./constants";
import type { MarketGroup, ScoreGroup } from "./types";

/** 取某个时段（及比分类型）的比分，对应 h5 utils getCurrentSc */
export function getCurrentSc(data: ScoreGroup[] | undefined, period: number | string, tyg: number | null = null) {
  const item = data?.find((el) => el.pe === Number(period) && (tyg == null || el.tyg === tyg));
  return item ? item.sc : null;
}

/** 取某玩法的第一个盘口，对应 h5 utils getMks */
export function getMks(data: MarketGroup[], mty: number) {
  const result = data.find((el) => el.mty === mty);
  if (!result || result.mks.length === 0) return { op: mty === 1005 ? [null, null, null] : [null, null] };
  return result.mks[0];
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 开赛时间，格式 DD-MM HH:mm（按浏览器本地时区，与 h5 的 dayjs 一致） */
export function formatBeginTime(ts: number) {
  const d = new Date(ts);
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** DD-MM */
export function formatDay(ts: number) {
  const d = new Date(ts);
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}`;
}

export const startOfDay = (ts: number) => new Date(ts).setHours(0, 0, 0, 0);
export const endOfDay = (ts: number) => new Date(ts).setHours(23, 59, 59, 999);

/** 运动名，斯诺克在 h5 里写死为 Bida */
export const sportName = (sports: Record<string, string> | undefined, sid?: number | null) =>
  sid == null ? "" : sid === SportId.Snooker ? "Bida" : sports?.[sid] ?? "";
