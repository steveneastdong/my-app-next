/**
 * 请求层（request.ts、fb-api.ts）抛出的唯一错误类型。
 * h5 的 axios 封装按情况 reject 字符串、响应体、{ name: "logout" }、{ code: 100000 } 或 HTTP 响应，调用方要猜形状；
 * 这里统一成一种，用 kind 区分原因。调用方主动取消的请求不在此列，仍是原生的 AbortError
 */
export type ApiErrorKind =
  /** 登录过期（code 5）：请求层已清掉登录信息并通知外壳弹登出提示，调用方不用再提示 */
  | "session"
  /** 因 IP 原因登录失效（code 5 且文案以 IP 开头）：不弹登出提示；code 固定为 100000，对应 h5 的 { code: 100000 } */
  | "session-ip"
  /** 账号或 IP 受限（75 账号冻结、40017 IP 拉黑、5012、15）：code、data、userMessage 是后端原样返回的 */
  | "blocked"
  /** 后端报错（500、24）：userMessage 一定有值 */
  | "busy"
  /** 维护中（全站维护 HTTP 302、体育维护 FB code 8）：请求层已跳到维护页 */
  | "maintenance"
  /** FB 令牌失效（14009、14010）：请求层已在刷新令牌，下一次请求会带上新的 */
  | "fb-token"
  /** 其他 HTTP 错误，或响应不是 JSON */
  | "http"
  /** 请求没发出去或没有响应：断网、超时、取不到 FB 服务地址 */
  | "network";

type ApiErrorInfo = {
  /** 后端的业务状态码 */
  code?: number;
  /** 后端返回的 data（如账号冻结的解冻时间、被拉黑的 IP） */
  data?: unknown;
  /** HTTP 状态码 */
  status?: number;
  /** 后端给的、可以直接显示给用户的文案 */
  userMessage?: string;
  /** 原始错误（fetch 抛出的 TypeError 等） */
  cause?: unknown;
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly code?: number;
  readonly data?: unknown;
  readonly status?: number;
  readonly userMessage?: string;

  constructor(kind: ApiErrorKind, { code, data, status, userMessage, cause }: ApiErrorInfo = {}) {
    const detail = [kind, status !== undefined && `HTTP ${status}`, code !== undefined && `code ${code}`, userMessage].filter(Boolean);
    super(`请求失败：${detail.join("，")}`, { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.code = code;
    this.data = data;
    this.status = status;
    this.userMessage = userMessage;
  }
}

/** 后端给的文案；没有时（断网、HTTP 错误等）返回 undefined，由调用方决定兜底文案 */
export const apiErrorMessage = (e: unknown) => (e instanceof ApiError ? e.userMessage : undefined);

/** 后端报错（500 / 24）时的文案，其他失败没有。对应 h5 里 typeof err === "string" 的分支 */
export const busyMessage = (e: unknown) => (e instanceof ApiError && e.kind === "busy" ? e.userMessage : undefined);

/** 登录已失效：请求层已经弹过登出提示或清掉了登录信息，调用方不用再提示 */
export const isSessionEnded = (e: unknown) => e instanceof ApiError && (e.kind === "session" || e.kind === "session-ip");
