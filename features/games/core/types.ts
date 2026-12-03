/** 游戏分类（后端 gameType） */
export enum GameCategory {
  /** 体育 */
  sports = "5",
  /** 捕鱼 */
  fishing = "3",
  /** 电子 */
  slot = "1",
  /** 棋牌 */
  viet = "2",
  /** 视讯 */
  live = "4",
  /** 彩票 */
  lottery = "6",
  /** 斗鸡 */
  chickenFight = "7",
  /** 虚拟体育 */
  eSports = "8",
}

/** 接口 /casino/third/casino/getGameMenu 的单项 */
export interface GameMenuItem {
  gameLogo: string;
  h5Logo: string;
  gameName: string;
  gameCode: string;
  platform: string;
  sort: number;
  gameType: string;
  gameCategory: string;
  gameLevel: string;
  status: number;
}

export type GameMenu = Record<string, GameMenuItem[]>;

/** 大厅里的一个厂商入口 */
export interface GameSupplier {
  /** `${gameType}/${platform}`，同时作为地址栏的 supplier 参数 */
  key: string;
  icon: string;
  name: string;
  logo: string;
  /** 0 表示维护中 */
  status: number;
  sort: number;
  gameCode: string;
  gameType: string;
  platform: string;
  /** 大于 1 表示有二级游戏列表，否则点击直接进入游戏 */
  gameLevel?: string;
  gameCategory?: string;
}

export interface GameCategoryData {
  label: string;
  /** 二级列表页的头图 */
  banner?: string;
  items: GameSupplier[];
}

export type Games = Partial<Record<GameCategory, GameCategoryData>>;

/** 接口 /casino/getCasinoHallList、/casino/getHotGames 的单项 */
export interface GameItem {
  casinoName?: string;
  gameType?: string;
  gameCode?: string;
  enName?: string;
  zhName?: string;
  vnName?: string;
  imgUrl?: string;
  // 后端返回值类型不固定，原样透传给进入游戏接口
  gameCategory?: unknown;
  status?: number;
}

/** PTSS 进入游戏时返回的登录表单参数 */
export interface PtssForm {
  domain: string;
  username: string;
  password: string;
  languageCode: string;
  gamecode: string;
  clientplatform: string;
  systemid: string;
}

/** 进入游戏接口的返回：get 为游戏地址，form 为 PTSS 的表单参数，html 为需要渲染启动页的 token */
export interface GameEntryRes {
  get?: string;
  form?: PtssForm;
  html?: string;
}

export interface BannerItem {
  id: string;
  bannerSort: number;
  bannerUrl: string;
  link?: string;
}
