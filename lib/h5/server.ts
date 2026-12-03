import "server-only";
import type { ApiRequest } from "./api-request";
import type { ApiResult } from "./types";

const MEMBER = process.env.APP_PROXY_MEMBER?.replace(/\/$/, "");

/**
 * 服务端直连后端的 POST 请求（只用于不需要登录的公开接口）。
 * 失败时返回 null，由页面决定是否让浏览器再请求一次，避免后端抖动导致构建或渲染失败。
 */
export async function serverPost<T>(path: string, body: unknown = {}): Promise<T | null> {
  if (!MEMBER) return null;
  try {
    const res = await fetch(`${MEMBER}/member${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept-Language": "vi-VN,vi;" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResult<T>;
    return json.code === 0 ? json.data : null;
  } catch {
    return null;
  }
}

/** 服务端直连后端的 GET 请求（公开接口），失败返回 null */
export async function serverGet<T>(path: string): Promise<T | null> {
  if (!MEMBER) return null;
  try {
    const res = await fetch(`${MEMBER}/member${path}`, {
      headers: { "Accept-Language": "vi-VN,vi;" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResult<T>;
    return json.code === 0 ? json.data : null;
  } catch {
    return null;
  }
}

/** 服务端发出共用定义里的请求（见 api-request.ts），失败返回 null */
export const serverSend = <T>({ path, body }: ApiRequest<T>) => serverPost<T>(path, body);
