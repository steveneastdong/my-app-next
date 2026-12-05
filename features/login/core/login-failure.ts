import { ApiError } from "@/lib/api-error";

/** 登录请求失败后怎么提示 */
export type LoginFailure =
  /** 弹出后端文案 */
  | { type: "message"; msg: string }
  /** 账号或 IP 受限：弹“联系客服”的提示，内容按 code 区分（75 账号冻结带解冻时间，40017 带被拉黑的 IP） */
  | { type: "blocked"; code: number; data: unknown };

/**
 * 对应 h5 Login 里 catch 的两个分支：字符串弹文案；code 为 75、100000、5012、15、40017 弹联系客服。
 * 其余失败（断网、HTTP 错误等）h5 不提示，这里也不提示
 */
export function loginFailure(error: unknown): LoginFailure | null {
  if (!(error instanceof ApiError)) return null;
  if (error.kind === "busy" && error.userMessage) return { type: "message", msg: error.userMessage };
  if ((error.kind === "blocked" || error.kind === "session-ip") && error.code !== undefined) return { type: "blocked", code: error.code, data: error.data };
  return null;
}
