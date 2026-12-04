import type { ScoreGroup } from "@/features/sports/core/types";

/** 赛事详情接口的数据结构（字段沿用后端缩写，对应 h5 enums/sports/matchTypes 的 MatchDetailApiRes） */

export interface DetailOption {
  /** 选项全称，如队名、比分 1-0 */
  na: string;
  /** 展示名，如 Nhà / Khách / +0.5 */
  nm: string;
  ty: number;
  /** 赔率，小于 0 为锁盘；偶尔缺失 */
  od?: number;
  /** 展示用赔率 */
  bod?: number;
  /** 盘口类型（欧 / 港 / 马来 / 印尼） */
  odt?: number;
}

export interface DetailMarket {
  id: number;
  /** 销售状态：1 开售，0 暂停，-1 未开售 */
  ss: number;
  /** 是否支持串关：1 支持 */
  au?: number;
  op: DetailOption[];
}

export interface DetailMarketGroup {
  /** 玩法类型 */
  mty: number;
  /** 时段 */
  pe: number;
  /** 玩法名，带时段时形如 “Cược chấp-Hiệp 1” */
  nm: string;
  /** 玩法标签（热门、让球、角球……） */
  tps?: string[];
  mks: DetailMarket[];
  /** 接口返回的原始顺序（前端补充） */
  index: number;
}

export interface MatchClock {
  /** 已进行秒数 */
  s?: number;
  /** 当前阶段 */
  pe?: number;
  /** 时钟是否在走 */
  r?: boolean;
}

export interface MatchVideo {
  have?: boolean;
  m3u8SD?: string;
  m3u8HD?: string;
  flvSD?: string;
  /** -1 时直接播放流地址，其余套用 web 播放页 */
  sourceType?: number;
  web?: string;
}

export interface MatchDetail {
  id: number;
  /** 开赛时间；冠军盘为结束时间 */
  bt: number;
  /** 比赛状态 */
  ms: number;
  sid: number;
  /** 赛事类型：1 冠军盘 */
  ty: number;
  /** 赛事名 */
  nm: string;
  lg: { id: number; na: string; lurl?: string; sid?: number };
  ts: { na: string; lurl?: string }[];
  nsg?: ScoreGroup[];
  mc?: MatchClock;
  mg: DetailMarketGroup[];
  vs?: MatchVideo;
  /** 动画地址 */
  as?: string[];
}
