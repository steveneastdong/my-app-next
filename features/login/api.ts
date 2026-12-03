"use client";

import { post } from "@/lib/h5/request";

/** 登录接口返回，对应 h5 api/user loginApi */
export type LoginResult = { token: string; uName: string; aName?: string };

export type LoginParams = {
  userName: string;
  password: string;
  acctType: number;
  rememberMe: 0 | 1;
  by: number;
  loginPlatform: number;
  fireToken?: string;
  device?: string;
};

/** 极验 v4 校验结果，作为查询参数随登录请求提交 */
export type CaptchaResult = Record<string, string>;

/**
 * 登录（对应 h5 loginApi）：
 * - 请求前记下用户名（风控 OTP 接口要用），App 内（fireToken）改用 by=5
 * - base-url 头告诉后端当前站点地址
 */
export function loginApi(params: LoginParams, captcha: CaptchaResult = {}) {
  localStorage.setItem("userName", params.userName);
  const fireToken = localStorage.getItem("fireToken");
  if (fireToken) Object.assign(params, { by: 5, fireToken, device: "android-h5" });
  sessionStorage.setItem("quickEntryShow", "");

  return post<LoginResult>("/member/login", params, {
    // h5 本地开发时传的是后端地址，线上传站点地址；这里只在 https 站点上传
    headers: location.origin.startsWith("https") ? { "base-url": location.origin } : undefined,
    query: captcha,
  }).then((res) => {
    if (res.code === 0 && res.data.aName) localStorage.setItem("agentAcct", res.data.aName);
    return res;
  });
}

/** 客服联系方式，对应 h5 getContactList */
export type Contact = { name: string; link: string; icon: string };
export const getContactList = () => post<Contact[]>("/member/front/contactConfig/list", {});

/** 设备风控 OTP：发送 / 校验（表单提交），返回 [类型, , , 手机号或邮箱] */
export const sendRiskOtpApi = (data: URLSearchParams) => post<string[]>("/ag/device/otp/send", data);
export const checkRiskOtpApi = (data: URLSearchParams) => post<unknown>("/ag/device/otp/verify", data);

/** 登录后公告 */
export type LoginPrompt = {
  id: string;
  promptTitle: string;
  promptContent: string;
  /** 逗号分隔的图片路径 */
  carouselPicture?: string;
  sort: number;
  /** 1 为置顶公告 */
  mainStatus: number;
};
export const getLoginPrompt = () => post<LoginPrompt[]>("/system/loginprompt/list", { loginPlatform: 1 });
export const checkRecord = () => post<unknown>("/member/validate/bonus/checkRecord", {});

/** 未登录时选过的盘口类型，登录后同步到账号（对应 h5 Login 里 currentSettingItem 的处理） */
type SettingItem = { codes: string; fcodes: string; secondList: { codes: string; fcodes: string }[] };
export async function syncOddsSetting() {
  let current: { codes?: string } | null = null;
  try {
    current = JSON.parse(localStorage.getItem("currentSettingItem") ?? "null");
  } catch {}
  if (!current) return;
  const { data } = await post<SettingItem[]>("/v1/match/config/info", { sourceType: 1 });
  const item = data?.find((el) => el.fcodes === "odds_type")?.secondList.find((el) => el.codes === current.codes);
  if (item) await post("/v1/match/config/update", { sourceType: 1, codes: item.codes, setValues: 1, fcodes: item.fcodes });
  localStorage.removeItem("currentSettingItem");
}
