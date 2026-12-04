import type { ScoreGroup } from "@/features/sports/core/types";
import type { DetailMarketGroup } from "./types";

/** 比赛状态，对应 h5 MatchStatusEnum */
export const MatchStatus = { Ended: 0, NotStarted: 4, Live: 5 } as const;

/** 比分类型，对应 h5 ResultTypeGroupEnum */
export const ScoreType = { Score: 5, Corner: 6, YellowCard: 7, RedCard: 8, SetScore: 5556, GameScore: 5559, Runs: 19 } as const;

/** 赛事类型：冠军盘 */
export const OUTRIGHT_MATCH = 1;
/** 列表分类：冠军 */
export const OUTRIGHT_PLAY_TYPE = 7;
/** 盘口销售状态：开售 / 未开售 */
export const MARKET_ACTIVE = 1;
export const MARKET_CLOSED = -1;

/** 玩法标签名，对应 h5 useMatchDictionaries('marketTag') */
export const MARKET_TAG: Record<string, string> = {
  p: "Phổ biến",
  h: "Cược chấp & Tài/Xỉu",
  s: "Ghi bàn",
  f: "Nửa trận",
  c: "Phạt góc",
  i: "Cược đặc biệt",
  cs: "Tỷ số chính xác",
  b: "Thẻ phạt",
  o: "Khác",
  q: "Hiệp",
  t: "15 phút",
  j: "Game",
  set: "Sets",
  qu: "Top 2 thứ tự bất kỳ",
  z: "Top 2 chính xác thứ tự",
  ps: "Loạt sút luân lưu",
  pro: "Đội thăng hạng",
  "1st": "Đội quán quân",
  "3rd": "Đội hạng ba",
  pa: "Cầu Thủ Ghi Bàn",
  leg: "Set",
  "180s": "(180 phút)",
  vset: "Set",
  inning: "Hiệp",
  game: "Game",
};

/** 盘口上方显示两队名的玩法（不带“和”），对应 h5 OddsSection/Parties SHOW_PARTIES_WITHOUT_EVEN */
export const PARTIES_WITHOUT_EVEN = [
  1000, 1006, 3002, 2001, 2012, 15002, 15004, 15005, 13002, 13004, 13005, 5002, 5006, 5007, 7001, 47002, 47004, 47005, 16001, 16004, 6001, 6010, 51002,
  51004, 51005, 4001, 4004, 8001, 8006, 177001, 177009, 178001, 178008, 1001001,
];

/** 盘口上方显示两队名并在中间显示“Hòa”的玩法，对应 SHOW_PARTIES_WITH_EVEN */
export const PARTIES_WITH_EVEN = [
  1002, 177013, 1001005, 1099, 1100, 1111, 1005, 1009, 1061, 3001, 2003, 7006, 16014, 16017, 6009, 4003, 8005, 24002, 177003, 178007, 1001003, 14001,
];

/** 波胆玩法：按主胜 / 平 / 客胜分三列显示 */
const CORRECT_SCORE = [1099, 1100, 1111];
export const isCorrectScore = (mty: number) => CORRECT_SCORE.includes(mty);

/** 上半场时段（用来取半场比分），对应 h5 helpers HALF_TIME_PERIODS */
const HALF_TIME_PERIODS = [1002, 3003, 6003, 8003, 4003, 177002, 178003, 1001002];
export const isHalfTimePeriod = (pe: number) => HALF_TIME_PERIODS.includes(pe);

/** 各运动逐节 / 逐盘比分对应的时段，对应 h5 MatchInfo SCORE_PERIODS（键为联赛的运动 id） */
export const SCORE_PERIODS: Record<number, number[]> = {
  3: [3005, 3006, 3007, 3008],
  15: [15002, 15003, 15004, 15005, 15006, 15007, 15008],
  5: [5002, 5003, 5004, 5005, 5006],
  13: [13002, 13003, 13004, 13005, 13006, 13007, 13008],
  47: [47002, 47003, 47004, 47005, 47006],
  51: [51002, 51003, 51004, 51005, 51006],
  6: [6005, 6006, 6007, 6008],
  178: [178005, 178006, 178007, 178008],
};

/** 逐节比分不显示合计的运动：棒球、篮球 */
export const NO_TOTAL_SPORTS = [7, 3];

/** 当前比分、角球、半场比分和网球等的当前局分，详情页头部和同联赛列表共用 */
export function getScores(data: { nsg?: ScoreGroup[]; ms?: number }) {
  const nsg = data.nsg ?? [];
  const currentScore: number[] = nsg.find((el) => el.tyg === ScoreType.Score || el.tyg === ScoreType.Runs)?.sc ?? [];
  const corner = nsg.find((el) => el.tyg === ScoreType.Corner)?.sc;
  const firstHalf = nsg.find((el) => el.tyg === ScoreType.Score && isHalfTimePeriod(el.pe))?.sc;
  const games = nsg.filter((el) => el.tyg === ScoreType.SetScore || el.tyg === ScoreType.GameScore);
  const currentGame = games.length ? games[games.length - 1]?.sc : undefined;
  const showing = currentGame ? (data.ms === MatchStatus.Ended ? [0, 0] : currentGame) : currentScore;
  return { showing, sub: currentGame ? currentScore : undefined, corner, firstHalf };
}

/** 出现过的玩法标签（按首次出现顺序），对应 h5 helpers getMarketTags */
export function getMarketTags(items: DetailMarketGroup[] = []) {
  const tags: string[] = [];
  for (const el of items) for (const t of el.tps ?? []) if (!tags.includes(t)) tags.push(t);
  return tags;
}

/** 记下每个选项的赔率，下次刷新后用来显示涨跌箭头，对应 h5 helpers cacheOdds */
export function cacheOdds(items: DetailMarketGroup[] = []) {
  const obj: Record<string, number> = {};
  for (const mg of items) for (const mk of mg.mks) for (const op of mk.op) if (typeof op.od === "number") obj[`${mk.id}/${op.na}`] = op.od;
  return obj;
}

/** 秒数格式化为 m:ss */
export function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s >= 10 ? s : `0${s}`}`;
}
