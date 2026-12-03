"use client";

import { alertModal } from "@/features/shell/modal";
import { clearSession, getToken } from "./session";
import type { ApiRequest } from "./api-request";
import type { ApiResult } from "./types";

/**
 * 浏览器端请求封装，对应 h5 的 src/api/index.ts（axios 实例）：
 * - baseURL 为 /member，自动带 token 和 Accept-Language
 * - 统一处理登录过期、IP 限制、全站维护等状态码
 */
const BASE = "/member";
const DEFAULT_LOCALE = "vi-VN,vi;";

let logoutAlertOpen = false;

function locale() {
  let value = localStorage.getItem("locale");
  if (!value) {
    value = DEFAULT_LOCALE;
    localStorage.setItem("locale", value);
  }
  return value;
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
  });

  // 全站维护：后端返回 302 并带上维护截止时间
  if (res.status === 302) {
    const body = await res.json().catch(() => null);
    const end = body?.data?.maitainEndTime;
    if (end) localStorage.setItem("globalMaintenanceTime", new Date(end).toLocaleString("sv").replace(/-/g, "/"));
    if (location.pathname !== "/globalMaintenance") location.href = "/globalMaintenance";
    throw res;
  }
  if (!res.ok) throw res;

  const json = (await res.json()) as ApiResult<T>;

  switch (json.code) {
    case 4: // IP 访问限制
      if (location.pathname !== "/ipAccessLimits") location.href = "/ipAccessLimits";
      break;
    case 5: // 登录过期
      clearSession();
      if (json.msg?.startsWith("IP")) throw { code: 100000 };
      if (!logoutAlertOpen) {
        logoutAlertOpen = true;
        void alertModal(json.msg ?? "", {
          confirmText: "BIẾT RỒI",
          subTitle: "ĐĂNG XUẤT!",
          onClose: () => {
            logoutAlertOpen = false;
            clearSession();
            location.href = "/login";
          },
        });
      }
      throw { name: "logout" };
    case 40017: // IP 被拉黑
    case 75: // 账号冻结
    case 5012:
    case 15:
      throw json;
    case 500:
    case 24:
      throw json.msg;
  }

  return json;
}

/** 发出共用定义里的请求（见 api-request.ts） */
export const send = <T>({ path, body }: ApiRequest<T>, signal?: AbortSignal) => post<T>(path, body, { signal });
