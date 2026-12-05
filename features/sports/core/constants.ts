import type { MatchQuery } from "@/domain/sports/types";

/** 体育列表页自己的常量；各模块共用的基础常量（运动 id、图标等）在 domain/sports/constants.ts */

export interface StatTab {
  id: number;
  des: string;
  desVi: string;
  type: number;
}

/**
 * 顶部大分类，对应 h5 enums/sports/statisticalList。
 * h5 里欧洲杯 / 美洲杯 / 奥运会 / 世界杯 几个专题分类都已注释掉，这里同样不包含。
 */
export const STAT_TABS: StatTab[] = [
  { id: 1, des: "滚球", desVi: "TRỰC TIẾP", type: 1 },
  { id: 2, des: "今日", desVi: "HÔM NAY", type: 3 },
  { id: 3, des: "早盘", desVi: "CƯỢC SỚM", type: 4 },
  { id: 7, des: "关注", desVi: "YÊU THÍCH", type: 200 },
  { id: 5, des: "冠军", desVi: "ĐỘI VÔ ĐỊCH", type: 7 },
  { id: 6, des: "串关", desVi: "CƯỢC XIÊN", type: 2 },
];

/** 常规体育的排序 */
export const SPORTS_ORDER = [100, 1, 177, 3, 178, 47, 5, 16, 13, 15, 7, 8, 2, 6, 4, 18, 19, 51, 14, 24, 92, 93];
/** 虚拟体育 */
export const VIRTUAL_SPORTS_ORDER = [1001, 1020, 1021, 1022, 1023, 1002];
/** 电竞 */
export const ESPORTS_ORDER = [164, 165, 179, 180];

/** “所有运动”弹窗里的运动，对应 h5 allList（虚拟体育、电竞、奥运在 h5 里已注释） */
export const ALL_SPORTS = [1, 177, 3, 178, 47, 5, 16, 13, 15, 7, 8, 2, 6, 4, 18, 19, 51, 24, 14, 92, 93];

// ---------- 赔率区，对应 h5 Lists/ItemContent/RenderOpWrap ----------

/** 有走地分时段玩法的运动 */
export const ROLLING_SIDS = [1, 177, 2];
const XA = [1010, 1013, 1014, 2011, 2012, 2013];
const KA = [1006, 1007, 1008, 1009, 1012, 2008, 2009, 2010];
const NON_ROLLING_OPTIONS = [178001, 3001, 4001, 8001, 18001, 19001, 5001, 13001, 51001, 15001, 47001, 6001, 7001, 16001, 24001, 14001, 92001, 20001, 78001, 17001];

/** 根据比赛阶段取当前要展示的玩法时段 */
export function sportOptions(sid: number, pe?: number) {
  if (!ROLLING_SIDS.includes(sid)) return NON_ROLLING_OPTIONS;
  if (pe != null && XA.includes(pe)) return [1006, 2007];
  if (pe != null && KA.includes(pe)) return [1013, 2006];
  return [1001, 177001, 2001];
}

/**
 * 热门赛事不包含的运动：F1、飞镖、台球（Pool）、五人足球（与 h5 一致）。
 * 玩法、时段编号的千位以上就是运动 id（如 92001 → 92），据此从列表的白名单里去掉
 */
const HOT_EXCLUDED_SIDS = [92, 20, 78, 17];
const notHotExcluded = (code: number) => !HOT_EXCLUDED_SIDS.includes(Math.floor(code / 1000));

/** 热门赛事只看让球，时段白名单为列表的去掉上面几个运动 */
export function hotSportOptions(sid: number, pe?: number) {
  return ROLLING_SIDS.includes(sid) ? sportOptions(sid, pe) : NON_ROLLING_OPTIONS.filter(notHotExcluded);
}

/** 显示三列（让球 / 大小 / 独赢）的运动 */
export const THREE_COL = [1, 177, 3, 178];

/** 让球、让分、让盘 */
export const MTY_HANDICAP = [1000, 177001, 3002, 4001, 8001, 178001, 5004, 18002, 19002, 13002, 51002, 15002, 47002, 2001, 6001, 7001, 16001, 14001, 24001, 92001, 20003, 78001, 17001];
/** 大小 */
export const MTY_TOTAL = [1007, 177002, 3003, 4002, 8002, 18001, 19001, 178002, 5001, 13001, 51001, 15001, 47001, 2002, 6002, 7003, 16003, 14003, 24002, 20005, 78003, 17002];
/** 独赢 */
export const MTY_1X2 = [1005, 177003, 3004, 178003];
/** 角球 */
export const MTY_CORNER = [1010];
/** 热门赛事的让球玩法 */
export const HOT_MTY_HANDICAP = MTY_HANDICAP.filter(notHotExcluded);

const CHAP = "Cược chấp";
const CHAP2 = "Cược Chấp";
const TAI_XIU = "Tài Xỉu";

/** 第一列标题 */
export const TITLE_FIRST: Record<number, string> = {
  1: CHAP, 177: CHAP, 3: CHAP2, 4: CHAP, 8: CHAP2, 178: CHAP2, 5: CHAP, 18: CHAP, 19: CHAP2, 13: CHAP2,
  14: "1x2", 51: CHAP, 15: CHAP2, 47: CHAP, 2: CHAP, 6: CHAP, 7: CHAP, 16: CHAP, 24: CHAP, 92: "H2H",
  20: "Winner", 78: "HDP", 17: CHAP,
};

/** 第二列标题 */
export const TITLE_SECOND: Record<number, string> = {
  1: TAI_XIU, 177: TAI_XIU, 3: TAI_XIU, 4: TAI_XIU, 8: TAI_XIU, 178: TAI_XIU, 5: "1x2", 18: TAI_XIU,
  19: TAI_XIU, 13: "1x2", 14: TAI_XIU, 51: TAI_XIU, 15: "1x2", 47: "1x2", 2: TAI_XIU, 6: TAI_XIU, 7: "1x2",
  16: "1x2", 24: TAI_XIU, 20: "HDP", 78: "Winner", 17: "1x2",
};

// ---------- 比分规则，对应 h5 Lists/ItemContent/rule.ts ----------

/** 板球赛制 */
export const CRICKET_FORMAT: Record<number, string> = { 1400001: "T10", 1400002: "T20", 1400003: "ODI", 1400004: "Test" };
/** 盘分（网球、排球、沙滩排球） */
export const PLATE_SCORE_SID = [5, 13, 51];
/** 局分（乒乓球、羽毛球） */
export const ROUND_SCORE_SID = [15, 47];
export const SPECIAL_SCORE_SID = [5, 13, 51, 15, 47];
/** 显示发球方的运动 */
export const FIRST_PLAY_TEAM_SID = [13, 15, 4, 2, 14, 47, 6, 16, 51, 5, 7];

const BO = (...n: number[]) => Object.fromEntries(n.map((x) => [String(x), `BO${x}`]));
/** 赛制简称（BO3 等） */
export const FORMAT_NAME: Record<number, Record<string, string>> = {
  5: BO(3, 5, 7),
  13: BO(5, 7),
  15: BO(3, 5, 7),
  // h5 原文 29 局写成了 BO329，照搬
  16: { ...BO(4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 31, 33, 35), "29": "BO329" },
  47: BO(3, 5, 7),
  51: BO(3, 5),
};

/** 每节比分 */
export const SPORT_PERIOD: Record<number, number[]> = {
  2: [2002, 2003, 2004, 2005, 2006],
  3: [3005, 3006, 3007, 3008, 3009],
  5: [5002, 5003, 5004, 5005, 5006],
  6: [6005, 6006, 6007, 6008],
  13: [13002, 13003, 13004, 13005, 13006, 13007, 13008, 13009, 13010, 13011, 13012, 13013, 13014],
  15: [15002, 15003, 15004, 15005, 15006, 15007, 15008, 15009, 15010, 15011, 15012, 15013, 15014],
};

/** 列表默认查询条件，对应 h5 stores/sports 的 query 初始值 */
export const DEFAULT_QUERY: MatchQuery = {
  beginTime: null,
  endTime: null,
  page: 1,
  size: 50,
  oddsFormat: 1,
  orderBy: 0,
  isPC: false,
  sportIds: [],
  leagueIds: [],
  type: 1,
  sportId: 1,
};
