import "server-only";
import type { ApiRequest } from "./api-request";
import type { ApiResult } from "./types";

const MEMBER = process.env.APP_PROXY_MEMBER?.replace(/\/$/, "");

let warnedNoMember = false;

/** 服务端取数失败时记一行日志（页面仍会让浏览器兜底再请求），便于从服务端日志看出首屏为何走了兜底 */
function logFailure(path: string, reason: string) {
  console.error(`[h5 server] ${path} 取数失败：${reason}`);
}

/**
 * 服务端直连后端（只用于不需要登录的公开接口）。
 * 失败时返回 null，由页面决定是否让浏览器再请求一次，避免后端抖动导致构建或渲染失败。
 */
async function serverFetch<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!MEMBER) {
    if (!warnedNoMember) {
      warnedNoMember = true;
      console.warn("[h5 server] 未配置 APP_PROXY_MEMBER，服务端不取数，全部由浏览器请求");
    }
    return null;
  }
  try {
    const res = await fetch(`${MEMBER}/member${path}`, {
      ...init,
      headers: { "Accept-Language": "vi-VN,vi;", ...init.headers },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      logFailure(path, `HTTP ${res.status}`);
      return null;
    }
    const json = (await res.json()) as ApiResult<T>;
    if (json.code !== 0) {
      logFailure(path, `code ${json.code}${json.msg ? ` ${json.msg}` : ""}`);
      return null;
    }
    return json.data;
  } catch (e) {
    logFailure(path, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    return null;
  }
}

/** 服务端 POST 请求（公开接口），失败返回 null */
export const serverPost = <T>(path: string, body: unknown = {}) =>
  serverFetch<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** 服务端 GET 请求（公开接口），失败返回 null */
export const serverGet = <T>(path: string) => serverFetch<T>(path, { method: "GET" });

/** 服务端发出共用定义里的请求（见 api-request.ts），失败返回 null */
export const serverSend = <T>({ path, body }: ApiRequest<T>) => serverPost<T>(path, body);
