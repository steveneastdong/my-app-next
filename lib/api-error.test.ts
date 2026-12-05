import { describe, expect, it } from "vitest";
import { ApiError, apiErrorMessage, busyMessage, isSessionEnded } from "./api-error";

describe("ApiError", () => {
  it("是 Error，带上分类、状态码和原始错误", () => {
    const cause = new TypeError("Failed to fetch");
    const e = new ApiError("network", { cause });
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe("ApiError");
    expect(e.kind).toBe("network");
    expect(e.cause).toBe(cause);
    expect(new ApiError("blocked", { code: 75, data: "2026-12-31", userMessage: "khóa" })).toMatchObject({ code: 75, data: "2026-12-31", userMessage: "khóa" });
  });

  it("message 里写明分类和状态码，方便看日志", () => {
    expect(new ApiError("http", { status: 503 }).message).toBe("请求失败：http，HTTP 503");
    expect(new ApiError("busy", { code: 500, userMessage: "Lỗi" }).message).toBe("请求失败：busy，code 500，Lỗi");
  });
});

describe("apiErrorMessage", () => {
  it("只取后端给的文案，没有时由调用方决定兜底", () => {
    expect(apiErrorMessage(new ApiError("busy", { userMessage: "Lỗi" }))).toBe("Lỗi");
    expect(apiErrorMessage(new ApiError("blocked", { code: 75, userMessage: "khóa" }))).toBe("khóa");
    expect(apiErrorMessage(new ApiError("http", { status: 503 }))).toBeUndefined();
    expect(apiErrorMessage(new TypeError("x"))).toBeUndefined();
    expect(apiErrorMessage("Lỗi")).toBeUndefined();
  });
});

describe("busyMessage", () => {
  it("只有后端报错（500 / 24）才有文案", () => {
    expect(busyMessage(new ApiError("busy", { userMessage: "Lỗi" }))).toBe("Lỗi");
    expect(busyMessage(new ApiError("blocked", { code: 75, userMessage: "khóa" }))).toBeUndefined();
    expect(busyMessage(null)).toBeUndefined();
  });
});

describe("isSessionEnded", () => {
  it("登录过期和 IP 原因的登录失效都算，其余不算", () => {
    expect(isSessionEnded(new ApiError("session"))).toBe(true);
    expect(isSessionEnded(new ApiError("session-ip", { code: 100000 }))).toBe(true);
    expect(isSessionEnded(new ApiError("blocked", { code: 75 }))).toBe(false);
    expect(isSessionEnded({ name: "logout" })).toBe(false);
  });
});
