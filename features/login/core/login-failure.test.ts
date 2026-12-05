import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { loginFailure } from "./login-failure";

describe("loginFailure", () => {
  it("后端报错（500 / 24）弹文案", () => {
    expect(loginFailure(new ApiError("busy", { code: 500, userMessage: "Lỗi" }))).toEqual({ type: "message", msg: "Lỗi" });
  });

  it.each([75, 5012, 15, 40017])("账号或 IP 受限（code %i）弹联系客服的提示，带上后端的 data", (code) => {
    expect(loginFailure(new ApiError("blocked", { code, data: "2026-12-31", userMessage: "x" }))).toEqual({ type: "blocked", code, data: "2026-12-31" });
  });

  it("IP 原因的登录失效按 code 100000 弹联系客服的提示", () => {
    expect(loginFailure(new ApiError("session-ip", { code: 100000 }))).toEqual({ type: "blocked", code: 100000, data: undefined });
  });

  it("其余失败（断网、HTTP 错误、登录过期、非请求错误）不提示", () => {
    expect(loginFailure(new ApiError("network"))).toBeNull();
    expect(loginFailure(new ApiError("http", { status: 503 }))).toBeNull();
    expect(loginFailure(new ApiError("session"))).toBeNull();
    expect(loginFailure(new TypeError("x"))).toBeNull();
  });
});
