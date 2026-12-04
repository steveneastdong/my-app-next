/** 注单接口的数据结构，对应 h5 enums/notes/orderBetList、priceList */

export interface OrderInfo {
  id?: number;
  detailId?: number;
  sportId: number;
  eventId?: string;
  homeName?: string;
  awayName?: string;
  tournamentId?: string;
  tournamentName: string;
  matchName: string;
  matchType?: number;
  matchPeriod: number;
  matchStatus: number;
  /** 赛事分组：1 滚球、2 串关、3 今日、4 早盘、7 冠军 */
  market: number;
  marketId?: string;
  marketType?: number;
  marketName: string;
  optionType?: number;
  optionName: string;
  oddsType: number;
  betOddsValue?: number;
  oddsValue: number;
  /** 下注时的比分 */
  betScore?: string;
  settelScore?: string;
  settleStatus?: number;
  /** 结算结果（串关子单），见 SETTLE_RESULT */
  settleResult?: number;
  handicap?: string;
  isInplay?: boolean;
  createTime: number;
  matchTime: number;
  matchId: number;
  marketTag?: string;
  cancelReasonName?: string;
  /** 滚球的比赛时钟 */
  mc?: { s?: number; pe?: number; r?: boolean; tp?: number };
}

export interface CashOutOrder {
  cashOutId: string;
  reserveCashOutId: string;
  cashOutAmount: number;
  expectPayoutAmount: number;
  type: number;
  orderStatus: number;
  cashOutTime: number;
}

/** 一张注单 */
export interface OrderList {
  userName: string;
  orderNo: string;
  thirdOrderNo: string;
  /** 串关类型，如 3x1*1 */
  betType: string;
  /** 0 单关，1 串关 */
  seriesType: number;
  betAmount: number;
  validBetAmount?: number;
  settleAmount: number;
  winlossAmount: number;
  /** 已提前结算次数 / 金额 / 返还 */
  cashOutCount: number;
  cashOutAmount: number;
  cashOutPayoutAmount: number;
  betStatus: number;
  winloseStatus?: number;
  oddsType: number;
  orderInfo: OrderInfo[];
  cashOutOrders?: CashOutOrder[];
  maxWinAmount: number;
  odds: number;
  betOdds?: number;
  rejectReasonStr?: string;
}

/** 列表统计：ct 单数、sa 投注额、cwl 输赢 */
export interface OrderStat {
  cid?: number;
  ct: number;
  sa: number;
  pa?: number;
  cwl: number;
}

export interface OrderListPage {
  current: number;
  size: number;
  list: OrderList[];
  total: number;
  pages: number;
  sts: OrderStat[];
}

/** 提前结算报价：amt 每单位返还，smis 最小金额，rcs 已预约次数 */
export interface CashOutPrice {
  oid?: string;
  st?: number;
  amt?: number;
  pmis?: number;
  smis?: number;
  rcs?: number;
}

/** 赛果某阶段的比分：pe 阶段，tyg 比分类型，sc [主, 客]，对应 h5 MatchResultNsg */
export interface MatchResultNsg {
  pe: number;
  tyg: number;
  sc: number[];
}

/** 游戏注单按游戏汇总，对应 h5 enums/notes/betSumData SumMap */
export interface GameBetSum {
  bettingTimes: number;
  betValidSum: number;
  betAmountSum: number;
  totalWinSum: number;
  platform: string;
  gameType: string;
  casinoGameLogo: string;
  casinoGameName: string;
}

/** 一条游戏注单，对应 h5 enums/notes/gameRecord GameRecord */
export interface GameRecord {
  id: number;
  globalId: string;
  userName: string;
  casinoName: string;
  casinoType: string;
  /** 1 电子、2 棋牌、3 捕鱼、4 视讯、5 体育、6 彩票 */
  gameType: number;
  playType?: string;
  gameName: string;
  createTime: string;
  betTime?: string;
  payoutTime?: string;
  betAmount: number;
  validAmount: number;
  payoutAmount: number;
  winLossAmount: number;
  betId?: string;
  betStatus: number;
  roundNo?: string;
  gameCode: string;
}

export interface GameRecordPage {
  current: number;
  size: number;
  list: GameRecord[];
  total: number;
  pages: number;
}
