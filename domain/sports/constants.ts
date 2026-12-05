import { FILE_BASE } from "@/lib/files";

/**
 * 体育业务各处都要用的基础常量（列表、详情、投注、注单）。
 * 只和体育列表页有关的常量在 features/sports/core/constants.ts
 */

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
