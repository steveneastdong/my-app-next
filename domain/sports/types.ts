/** 赛事接口的数据结构（字段沿用后端的缩写，对应 h5 enums/sports/matchTypes） */

export interface MatchOption {
  /** 选项名，如 -0.5 / Tài */
  nm?: string;
  /** 全称 */
  na?: string;
  ty?: number;
  /** 赔率，-999 表示锁盘 */
  od?: number;
  /** 展示用赔率 */
  bod?: number;
  /** 盘口类型（欧 / 港 / 马来 / 印尼） */
  odt?: number;
  li?: string;
}

export interface Market {
  id?: number;
  /** 销售状态，1 为可投注 */
  ss?: number;
  /** 是否支持串关：1 支持 */
  au?: number;
  op: MatchOption[];
  li?: string;
}

export interface MarketGroup {
  /** 玩法类型 */
  mty: number;
  /** 时段 */
  pe: number;
  nm?: string;
  /** 玩法标签 */
  tps?: string[];
  mks: Market[];
}

export interface ScoreGroup {
  pe: number;
  tyg: number;
  sc: [number, number];
}

export interface MatchItem {
  id: number;
  /** 开赛时间（毫秒） */
  bt: number;
  /** 运动 id */
  sid: number;
  /** 比赛状态 */
  ms?: number;
  matchStatus?: number;
  /** 比赛时钟：s 秒数，pe 阶段，r 是否在走 */
  mc?: { s?: number; pe?: number; r?: boolean };
  lg: { id: number; na: string; lurl?: string };
  ts: { na: string; lurl?: string }[];
  nsg?: ScoreGroup[];
  mg: MarketGroup[];
  /** 玩法总数 */
  tms?: number;
  subscribe?: boolean;
  /** 视频 */
  vs?: { have?: boolean };
  /** 动画 */
  as?: unknown[];
  /** 中立场 */
  ne?: number;
  /** 发球方 */
  ssi?: number;
  /** 赛制 */
  formatId?: string | number;
  fmt?: number;
  /** 冠军盘赛事名与首字母 */
  nm?: string;
  firstChar?: string;
  /** 所在页码（前端补充） */
  page?: number;
}

export interface MatchListPage {
  page: number;
  size: number;
  total: number;
  totalPage: number;
  list: MatchItem[];
}

export interface SportCount {
  sid: number;
  /** 赛事数 */
  c: number;
  mt?: number;
}

/** 赛事统计 */
export interface Statistics {
  tc?: number;
  sl: { ty: number; tc?: number; ssl: SportCount[] }[];
  hls?: { id: number; mt: number; na: string; sid: number }[];
}

/** 列表查询条件，对应 h5 stores/sports 的 query */
export interface MatchQuery {
  beginTime: number | null;
  endTime: number | null;
  page: number;
  size: number;
  oddsFormat: number;
  orderBy: 0 | 1;
  isPC: boolean;
  sportIds: number[];
  leagueIds: number[];
  type: number;
  sportId: number | null;
  leagueId?: number | null;
}

/** 联赛筛选里的联赛 */
export interface OnSaleLeague {
  leagueId: number;
  leagueName: string;
  leagueLogo?: string;
  firstChar: string;
}

/** 语言文件里用到的几张表：运动名、比赛阶段名、比赛状态名 */
export interface SportsLanguage {
  sports: Record<string, string>;
  matchPeriod: Record<string, string>;
  matchStatus: Record<string, string>;
}
