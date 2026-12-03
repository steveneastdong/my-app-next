import { FILE_BASE } from "@/lib/h5/files";
import type { MatchQuery } from "./types";

/** 体育图标放在后端静态目录，对应 h5 utils getS3Url */
export const s3Url = (path: string) => `${FILE_BASE}/static/sports/images${path}`;

/** 球队没有队徽时的默认图 */
export const COMPANY_LOGO = "https://thang.2qwin.top/file/static/sports/images/common/img/2qLogo.png";
export const EMPTY_SUBSCRIBE_PNG = "https://thang.2qwin.top/file/static/sports/images/common/img/empty-subscrible.png";

/** 玩法类型，对应 h5 enums/sports/matchTypes 的 MatchPlayTypeEnum */
export const PlayType = {
  Live: 1,
  Parlay: 2,
  Today: 3,
  Early: 4,
  Outright: 7,
  /** 热门赛事卡片上关注时用的类型 */
  Hot: 10,
  Favorite: 200,
} as const;

/** 逻辑里用到的运动 id */
export const SportId = {
  Football: 1,
  IceHockey: 2,
  Basketball: 3,
  AmericanFootball: 6,
  Cricket: 14,
  Snooker: 16,
  ESportsBasketball: 178,
  Formula1: 92,
  /** “虚拟体育”“电竞”在导航里合并成的一项（不是真实运动） */
  VirtualGroup: 10000,
  EsportsGroup: 10001,
} as const;

/** 比赛时钟倒着走的运动（篮球、冰球等） */
export const COUNTDOWN_SIDS: number[] = [SportId.IceHockey, SportId.Basketball, SportId.ESportsBasketball, SportId.AmericanFootball];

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

const SMALL: Record<number, string> = {
  1: "football", 3: "basketball", 16: "billiards", 13: "volleyball", 15: "tableTennis", 7: "baseball",
  6: "americanFootball", 4: "rugby", 18: "mixedMartialArts", 19: "boxing", 177: "electronicSportsFootball",
  178: "electronicSportsBasketball", 5: "tennis", 47: "badminton", 8: "handball", 2: "iceHockey",
  51: "beachVolleyball", 14: "cricket", 24: "waterball", 10000: "virtualSports", 10001: "esports",
  1020: "virtualHorse", 1021: "virtualGreyhounds", 1022: "virtualSpeedway", 1023: "virtualMotorbike",
  1002: "virtualBasketball", 164: "dota2", 165: "lol", 179: "cs", 180: "kog", 92: "Formula1",
  93: "Specials", 100: "olympic-logo", 17: "Futsal", 20: "Darts", 12: "Golf", 95: "Motorcycle",
  25: "Cycling", 94: "StockCarRacing", 78: "Pool",
};

/** 大图文件名：多数是 `xxx-large`，虚拟体育 / 电竞是 `xxxLarge`，少数与小图同名 */
const LARGE_SPECIAL: Record<number, string> = {
  1001: "virtualSoccerLarge", 1020: "virtualHorseLarge", 1021: "virtualGreyhoundsLarge", 1022: "virtualSpeedwayLarge",
  1023: "virtualMotorbikeLarge", 1002: "virtualBasketballLarge", 164: "dota2Large", 165: "lolLarge", 179: "csLarge",
  180: "kogLarge", 92: "Formula1", 93: "Specials", 100: "olympic-logo",
};

const imgPath = (name: string) => s3Url(`/sports/img/SportsList/${name}.png`);

/** 运动小图标（h5 sportImg）；1001 在 h5 里也用的大图 */
export const sportImg = (sid: number): string | undefined =>
  sid === 1001 ? sportImgLarge(1001) : SMALL[sid] ? imgPath(SMALL[sid]) : undefined;

/** 运动大图标（h5 sportImgLarge） */
export const sportImgLarge = (sid: number): string | undefined => {
  if (LARGE_SPECIAL[sid]) return imgPath(LARGE_SPECIAL[sid]);
  return SMALL[sid] ? imgPath(`${SMALL[sid]}-large`) : undefined;
};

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

/** 比赛状态决定显示哪些元素，对应 h5 hooks/useMatchTimer 的 Mt */
const MATCH_STATUS_SHOW: Record<string, { play: boolean; score: boolean; time: boolean }> = {
  0: { play: true, score: true, time: false },
  1: { play: false, score: false, time: true },
  2: { play: false, score: true, time: false },
  3: { play: false, score: true, time: false },
  4: { play: false, score: false, time: true },
  5: { play: true, score: true, time: true },
  6: { play: false, score: false, time: true },
  7: { play: false, score: true, time: true },
  8: { play: false, score: true, time: false },
};

export const showByMatchStatus = (status?: number) => MATCH_STATUS_SHOW[String(status)] ?? MATCH_STATUS_SHOW[1];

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
