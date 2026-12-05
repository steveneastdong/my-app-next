"use client";

import { ApiError } from "./api-error";
import { clearSession, getToken } from "./session";
import type { ApiRequest } from "./api-request";
import type { ApiResult } from "./types";
import { LocalKey } from "./storage";

/**
 * 浏览器端请求封装，对应 h5 的 src/api/index.ts（axios 实例）：
 * - baseURL 为 /member，自动带 token 和 Accept-Language
 * - 统一处理登录过期、IP 限制、全站维护等状态码
 * - 失败时抛出 ApiError（见 api-error.ts）；h5 在这些地方 reject 的是字符串、响应体等不同形状
 */
const BASE = "/member";
const DEFAULT_LOCALE = "vi-VN,vi;";

/** 500 / 24 没有带文案时的提示 */
export const SYSTEM_BUSY_MSG = "Hệ thống bận, vui lòng thử lại sau";

/** 请求语言：与 h5 一样存在 localStorage（没有时写入默认值），读一次后缓存在内存里 */
let cachedLocale: string | null = null;
function locale() {
  if (cachedLocale) return cachedLocale;
  let value = localStorage.getItem(LocalKey.Locale);
  if (!value) {
    value = DEFAULT_LOCALE;
    localStorage.setItem(LocalKey.Locale, value);
  }
  cachedLocale = value;
  return value;
}

type SessionExpiredHandler = (msg: string) => void;

/** 登录过期且外壳还没注册处理方式时：直接回登录页 */
const goLogin: SessionExpiredHandler = () => {
  location.href = "/login";
};
let onSessionExpired: SessionExpiredHandler = goLogin;

/**
 * 注册登录过期（code 5）时的处理，如弹出登出提示后跳登录页；由页面外壳注册，请求层不依赖具体界面。
 * 同时有多个请求过期时每次都会调用，去重由处理方负责。返回注销函数
 */
export function setSessionExpiredHandler(handler: SessionExpiredHandler) {
  onSessionExpired = handler;
  return () => {
    if (onSessionExpired === handler) onSessionExpired = goLogin;
  };
}

export type PostInit = {
  signal?: AbortSignal;
  /** 额外请求头 */
  headers?: Record<string, string>;
  /** 拼到 URL 上的查询参数（对应 axios 的 params） */
  query?: Record<string, string | number | undefined>;
};

/** data 为 URLSearchParams 时按表单提交（与 axios 一致），否则按 JSON 提交 */
export async function post<T = unknown>(url: string, data: unknown = {}, init?: PostInit): Promise<ApiResult<T>> {
  const isForm = data instanceof URLSearchParams;
  const headers: Record<string, string> = {
    "Content-Type": isForm ? "application/x-www-form-urlencoded" : "application/json",
    "Accept-Language": locale(),
    ...init?.headers,
  };
  const token = getToken();
  if (token) headers.token = token;

  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(init?.query ?? {})) if (v !== undefined) query.set(k, String(v));
  const qs = query.toString();

  const res = await fetch(`${BASE}${url}${qs ? `?${qs}` : ""}`, {
    method: "POST",
    headers,
    body: isForm ? data.toString() : JSON.stringify(data ?? {}),
    signal: init?.signal,
  }).catch((cause: unknown) => {
    // 调用方主动取消的请求原样抛出，取消不算请求失败
    if (init?.signal?.aborted) throw cause;
    throw new ApiError("network", { cause });
  });

  // 全站维护：后端返回 302 并带上维护截止时间
  if (res.status === 302) {
    const body = await res.json().catch(() => null);
    const end = body?.data?.maitainEndTime;
    if (end) localStorage.setItem(LocalKey.MaintenanceEnd, new Date(end).toLocaleString("sv").replace(/-/g, "/"));
    if (location.pathname !== "/globalMaintenance") location.href = "/globalMaintenance";
    throw new ApiError("maintenance", { status: res.status });
  }
  if (!res.ok) throw new ApiError("http", { status: res.status });

  const json = (await res.json().catch((cause: unknown) => {
    throw new ApiError("http", { status: res.status, cause });
  })) as ApiResult<T>;

  switch (json.code) {
    case 4: // IP 访问限制
      if (location.pathname !== "/ipAccessLimits") location.href = "/ipAccessLimits";
      break;
    case 5: // 登录过期
      clearSession();
      if (json.msg?.startsWith("IP")) throw new ApiError("session-ip", { code: 100000 });
      onSessionExpired(json.msg ?? "");
      throw new ApiError("session", { code: json.code });
    case 40017: // IP 被拉黑
    case 75: // 账号冻结
    case 5012:
    case 15:
      throw new ApiError("blocked", { code: json.code, data: json.data, userMessage: json.msg || undefined });
    case 500:
    case 24:
      throw new ApiError("busy", { code: json.code, userMessage: json.msg || json.message || SYSTEM_BUSY_MSG });
  }

  return json;
}

/** 发出共用定义里的请求（见 api-request.ts） */
export const send = <T>({ path, body }: ApiRequest<T>, signal?: AbortSignal) => post<T>(path, body, { signal });
