"use client";

import { alertModal } from "@/features/shell/modal";
import { clearSession, getToken } from "./session";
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

export async function post<T = unknown>(url: string, data: unknown = {}, init?: { signal?: AbortSignal }): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept-Language": locale(),
  };
  const token = getToken();
  if (token) headers.token = token;

  const res = await fetch(`${BASE}${url}`, {
    method: "POST",
    headers,
    body: JSON.stringify(data ?? {}),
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
