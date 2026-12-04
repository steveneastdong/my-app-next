/**
 * 浏览器本地存储的键名，集中在这里：键名与 h5 保持一致（两边共用同一份数据，App 内嵌页也会读写），不要改值。
 * 登录信息（token、userName）的读写走 lib/session.ts，其余地方用这里的常量，不要再手写字符串。
 * 例外：app/layout.tsx 里首屏前执行的内联脚本只能写字面量，改键名时要一起改。
 * 只在单个模块内使用的键（如游戏启动页、详情页的玩法置顶）定义在各自模块里。
 */
export const LocalKey = {
  Token: "token",
  UserName: "userName",
  /** 请求头 Accept-Language 的值 */
  Locale: "locale",
  /** 盘口类型（欧盘、港盘……），见 features/betting/odds.ts 的 OddsType */
  OddsType: "oddsType",
  /** 顶部 App 下载条是否被关掉："1" 为已关 */
  AppDownloadClosed: "isClose",
  /** App 内嵌页带进来的推送令牌，有值说明在 App 里 */
  FireToken: "fireToken",
  /** 登录接口返回的代理账号 */
  AgentAcct: "agentAcct",
  /** 未登录时选过的盘口设置，登录后同步到账号 */
  PendingOddsSetting: "currentSettingItem",
  /** 游戏注单页的查询条件，从明细页返回时恢复 */
  GameHistoryQuery: "betHistory",
  /** 登录页“记住密码”保存的密码（沿用 h5） */
  SavedPassword: "password",
  /** 全站维护的结束时间 */
  MaintenanceEnd: "globalMaintenanceTime",
  /** FB 数据源的服务地址和令牌 */
  FbApiUrl: "fbMatchApiUrl",
  FbToken: "fbMatchApiToken",
} as const;

export const SessionKey = {
  /** 体育维护中 */
  SportMaintaining: "isMaintaining",
  QuickEntryShow: "quickEntryShow",
  EntryPosition: "entryPosition",
} as const;

/** 当前盘口类型，默认欧盘（1） */
export const getOddsType = () => Number(localStorage.getItem(LocalKey.OddsType) || 1);
export const setOddsType = (oddsType: number) => localStorage.setItem(LocalKey.OddsType, String(oddsType));
