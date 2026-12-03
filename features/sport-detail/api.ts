"use client";

import { post } from "@/lib/h5/request";
import type { ApiResult } from "@/lib/h5/types";
import type { MatchDetail } from "./types";

/**
 * 赛事详情走 FB 数据源（第三方体育数据服务），对应 h5 api/fbApi.ts：
 * - 服务地址由会员后台 GET /v1/match/getUrl 下发，缓存在 localStorage（fbMatchApiUrl）
 * - 已登录时带上 /v1/match/getToken 换来的令牌（fbMatchApiToken），未登录不带也能取数
 */
const API_URL_KEY = "fbMatchApiUrl";
const TOKEN_KEY = "fbMatchApiToken";

function readToken(): { token?: string; apiUrl?: string } | null {
  try {
    return JSON.parse(localStorage.getItem(TOKEN_KEY) ?? "null");
  } catch {
    return null;
  }
}

let urlRequest: Promise<string | null> | null = null;

/** FB 服务地址：优先用服务端带下来的，其次本地缓存，都没有时向会员后台要 */
export function fbApiUrl(serverUrl?: string | null): Promise<string | null> {
  if (serverUrl) {
    localStorage.setItem(API_URL_KEY, serverUrl);
    return Promise.resolve(serverUrl);
  }
  const cached = localStorage.getItem(API_URL_KEY) ?? readToken()?.apiUrl;
  if (cached) return Promise.resolve(cached);
  urlRequest ??= fetch("/member/v1/match/getUrl")
    .then((res) => res.json() as Promise<ApiResult<string>>)
    .then((json) => {
      if (json.code !== 0 || !json.data) return null;
      localStorage.setItem(API_URL_KEY, json.data);
      return json.data;
    })
    .catch(() => null)
    .finally(() => (urlRequest = null));
  return urlRequest;
}

/**
 * 登录后向会员后台换取 FB 令牌，对应 h5 auth-context 里 userName 变化时调用的 getFbMatchApiToken。
 * 投注前查询赔率 / 限额等接口必须带令牌，否则返回未登录
 */
export const fetchFbToken = () =>
  post("/v1/match/getToken", {})
    .then((res) => {
      if (res.code === 0 && res.data) localStorage.setItem(TOKEN_KEY, JSON.stringify(res.data));
    })
    .catch(() => {});

/** FB 令牌过期：向会员后台刷新，对应 h5 api/match refreshToken */
const refreshToken = () =>
  post("/v1/match/refreshToken", {})
    .then((res) => localStorage.setItem(TOKEN_KEY, JSON.stringify(res.data)))
    .catch(() => {});

export async function fbPost<T>(path: string, body: unknown, signal?: AbortSignal): Promise<ApiResult<T>> {
  const base = await fbApiUrl();
  if (!base) throw new Error("FB 服务地址不存在");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = readToken()?.token;
  if (token) headers.authorization = token;

  const res = await fetch(`${base}${path}`, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!res.ok) throw res;
  const json = (await res.json()) as ApiResult<T>;
  // 体育维护
  if (json.code === 8) {
    sessionStorage.setItem("isMaintaining", "true");
    location.href = "/sportMaintenance";
    throw json;
  }
  // 14010 登录超时、14009 未登录：刷新令牌，下一轮再取
  if (json.code === 14010 || json.code === 14009) {
    void refreshToken();
    throw json;
  }
  return json;
}

/** 赛事详情；给每个玩法补上原始顺序 index，用于排序 */
export async function getMatchDetail(matchId: number, signal?: AbortSignal) {
  const res = await fbPost<Omit<MatchDetail, "mg"> & { mg?: Omit<MatchDetail["mg"][number], "index">[] }>(
    "/v1/match/getMatchDetail",
    { matchId, oddsType: Number(localStorage.getItem("oddsType") || 1), languageType: "VIE" },
    signal,
  );
  const data = res.data ? ({ ...res.data, mg: (res.data.mg ?? []).map((el, index) => ({ ...el, index })) } as MatchDetail) : undefined;
  return { ...res, data };
}

/** 看视频的时长统计（已登录才上报），对应 h5 api/match matchVideoStatistics */
export const matchVideoStatistics = (params: Record<string, unknown>) => post("/chat/sport/chat/video/statistics/add", params).catch(() => {});
