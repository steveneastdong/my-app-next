import type { ScoreGroup } from "@/features/sports/core/types";

/** 投注单里保存的赛事信息（只留展示要用的字段），对应 h5 stores/betting 的 TeamInfo */
export interface BetTeamInfo {
  id: number;
  /** 赛事名（冠军盘没有队伍时展示） */
  nm?: string;
  sid: number;
  ts: { na: string; lurl?: string }[];
  lg: { na: string };
  nsg?: ScoreGroup[];
  bt: number;
  mc?: { pe?: number; r?: boolean; s?: number; tp?: number };
  ms?: number;
}

/** 投注单的一项，对应 h5 SelectDataInterface；实时赔率接口返回后会补上 smin / smax / ip */
export interface BetItem {
  /** `${赛事id}-${盘口id}` */
  betKey: string;
  matchId: number;
  teamInfo: BetTeamInfo;
  /** 赛事分组：1 滚球、2 串关、3 今日、4 早盘、7 冠军 */
  type: number;
  /** 玩法类型 */
  mty: number;
  /** 玩法时段 */
  pe?: number;
  /** 玩法名 */
  mgNm?: string;
  /** 盘口 id */
  marketId: number;
  na: string;
  nm: string;
  /** 销售状态：1 开售，0 暂停，-1 未开售 */
  ss: number;
  /** 是否支持串关：1 支持 */
  au?: number;
  /** 欧盘赔率（提交用） */
  od: number;
  /** 当前盘口类型下的赔率（展示用） */
  bod: number;
  /** 盘口类型 */
  odt?: number;
  /** 选项类型（主、客、大、小……） */
  ty: number;
  tps?: string[];
  /** 单注最小 / 最大金额 */
  smin: number;
  smax: number;
  ip?: unknown;
  /** 加入投注单的时间，用来推算比赛时钟（h5 没有这个字段） */
  addedAt?: number;
  /** 下单时生成，用来匹配订单结果推送 */
  webSocketId?: string;
  thirdOrderNo?: string;
}

/** 串关组合，对应 h5 sosItem */
export interface SosItem {
  /** 子单个数，如 4 场的 3 串 1×4 为 4 */
  in: number;
  /** 最小 / 最大投注额 */
  mi: number;
  mx: number;
  /** 子单选项个数，全串关为 0 */
  sn: number;
  /** 组合赔率 */
  sodd: number;
  betAmount: string;
  webSocketId?: string;
  thirdOrderNo?: string;
  idx?: number;
}

export interface BetAmountValue {
  betKey: string;
  amountValue: string;
}

/** 下单状态，对应 h5 BetOrderStatusEnum */
export const OrderStatus = {
  /** 未提交 */
  Initial: 0,
  /** 确认中 */
  Confirm: 1,
  /** 已提交 */
  Submit: 2,
  /** 成功 */
  Success: 3,
  /** 失败 */
  Fail: 4,
  /** 提交失败 */
  SubmitError: 5,
} as const;
export type OrderStatusValue = (typeof OrderStatus)[keyof typeof OrderStatus];

/** 投注前查询赔率接口（FB /v1/order/batchBetMatchMarketOfJumpLine）的返回 */
export interface JumpLineResult {
  bms: {
    /** 盘口 id */
    mid: number;
    ss: number;
    au?: number;
    smin: number;
    smax: number;
    ip?: unknown;
    op?: { od: number; bod: number; odt?: number };
  }[];
  sos?: Omit<SosItem, "betAmount">[];
}
