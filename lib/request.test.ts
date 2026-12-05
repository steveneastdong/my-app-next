import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** 浏览器环境的最小替身：localStorage、location、window 事件 */
function stubBrowser(path = "/sports") {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  });
  const location = { pathname: path, href: `https://h5.test${path}` };
  vi.stubGlobal("location", location);
  vi.stubGlobal("window", { localStorage: globalThis.localStorage, dispatchEvent: () => true });
  return { store, location };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function load() {
  vi.resetModules();
  return import("./request");
}

describe("post", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("带上 token 和语言，按 JSON 发到 /member", async () => {
    const { store } = stubBrowser();
    store.set("token", "tk");
    fetchMock.mockResolvedValue(json({ code: 0, data: 1 }));
    const { post } = await load();
    await expect(post("/a", { x: 1 })).resolves.toEqual({ code: 0, data: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/member/a");
    const headers = init?.headers as Record<string, string>;
    expect(headers.token).toBe("tk");
    expect(headers["Accept-Language"]).toBe("vi-VN,vi;");
    expect(store.get("locale")).toBe("vi-VN,vi;");
  });

  it("语言读一次后缓存，不再每次读 localStorage", async () => {
    stubBrowser();
    fetchMock.mockImplementation(async () => json({ code: 0, data: null }));
    const { post } = await load();
    await post("/a");
    const getItem = vi.spyOn(localStorage, "getItem");
    await post("/b");
    expect(getItem.mock.calls.filter(([k]) => k === "locale")).toHaveLength(0);
  });

  it("登录过期：清空登录信息，调用注册的处理并抛出 session", async () => {
    const { store } = stubBrowser();
    store.set("token", "tk");
    fetchMock.mockResolvedValue(json({ code: 5, msg: "Hết hạn" }));
    const { post, setSessionExpiredHandler } = await load();
    const handler = vi.fn();
    const unregister = setSessionExpiredHandler(handler);
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "session" });
    expect(handler).toHaveBeenCalledWith("Hết hạn");
    expect(store.has("token")).toBe(false);
    unregister();
  });

  it("登录过期但外壳没有注册处理时，直接回登录页", async () => {
    const { location } = stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 5, msg: "x" }));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "session" });
    expect(location.href).toBe("/login");
  });

  it("IP 原因的登录过期抛出 session-ip（code 100000），不弹登出提示", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 5, msg: "IP blocked" }));
    const { post, setSessionExpiredHandler } = await load();
    const handler = vi.fn();
    setSessionExpiredHandler(handler);
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "session-ip", code: 100000 });
    expect(handler).not.toHaveBeenCalled();
  });

  it("500 / 24 抛出 busy，带后端文案，没有文案时用兜底提示", async () => {
    stubBrowser();
    const { post, SYSTEM_BUSY_MSG } = await load();
    fetchMock.mockResolvedValueOnce(json({ code: 500, msg: "Lỗi" }));
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "busy", code: 500, userMessage: "Lỗi" });
    fetchMock.mockResolvedValueOnce(json({ code: 24 }));
    await expect(post("/a")).rejects.toMatchObject({ kind: "busy", code: 24, userMessage: SYSTEM_BUSY_MSG });
  });

  it.each([75, 40017, 5012, 15])("账号或 IP 受限（code %i）抛出 blocked，带上后端的 code、data 和文案", async (code) => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({ code, msg: "frozen", data: { ip: "1.2.3.4" } }));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "blocked", code, data: { ip: "1.2.3.4" }, userMessage: "frozen" });
  });

  it("断网抛出 network，带上原始错误", async () => {
    stubBrowser();
    const cause = new TypeError("Failed to fetch");
    fetchMock.mockRejectedValue(cause);
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "network", cause });
  });

  it("调用方取消的请求原样抛出，不算请求失败", async () => {
    stubBrowser();
    const ctrl = new AbortController();
    ctrl.abort();
    const abort = new DOMException("aborted", "AbortError");
    fetchMock.mockRejectedValue(abort);
    const { post } = await load();
    await expect(post("/a", {}, { signal: ctrl.signal })).rejects.toBe(abort);
  });

  it("响应不是 JSON 时抛出 http", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "http", status: 200 });
  });

  it("IP 访问限制跳到限制页，仍返回响应", async () => {
    const { location } = stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 4 }));
    const { post } = await load();
    await expect(post("/a")).resolves.toMatchObject({ code: 4 });
    expect(location.href).toBe("/ipAccessLimits");
  });

  it("全站维护（302）记下截止时间并跳维护页", async () => {
    const { store, location } = stubBrowser();
    fetchMock.mockResolvedValue(json({ data: { maitainEndTime: Date.UTC(2026, 11, 5, 3, 0, 0) } }, 302));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "maintenance", status: 302 });
    expect(location.href).toBe("/globalMaintenance");
    expect(store.get("globalMaintenanceTime")).toMatch(/^2026\/12\/05 \d{2}:00:00$/);
  });

  it("其他 HTTP 错误抛出 http，带上状态码", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({}, 503));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject({ name: "ApiError", kind: "http", status: 503 });
  });
});
