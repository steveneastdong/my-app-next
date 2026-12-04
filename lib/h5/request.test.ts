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

  it("登录过期：清空登录信息，调用注册的处理并抛出 logout", async () => {
    const { store } = stubBrowser();
    store.set("token", "tk");
    fetchMock.mockResolvedValue(json({ code: 5, msg: "Hết hạn" }));
    const { post, setSessionExpiredHandler } = await load();
    const handler = vi.fn();
    const unregister = setSessionExpiredHandler(handler);
    await expect(post("/a")).rejects.toEqual({ name: "logout" });
    expect(handler).toHaveBeenCalledWith("Hết hạn");
    expect(store.has("token")).toBe(false);
    unregister();
  });

  it("登录过期但外壳没有注册处理时，直接回登录页", async () => {
    const { location } = stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 5, msg: "x" }));
    const { post } = await load();
    await expect(post("/a")).rejects.toEqual({ name: "logout" });
    expect(location.href).toBe("/login");
  });

  it("IP 原因的登录过期抛出 code 100000，不弹登出提示", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 5, msg: "IP blocked" }));
    const { post, setSessionExpiredHandler } = await load();
    const handler = vi.fn();
    setSessionExpiredHandler(handler);
    await expect(post("/a")).rejects.toEqual({ code: 100000 });
    expect(handler).not.toHaveBeenCalled();
  });

  it("500 / 24 抛出文案，没有文案时用兜底提示", async () => {
    stubBrowser();
    const { post, SYSTEM_BUSY_MSG } = await load();
    fetchMock.mockResolvedValueOnce(json({ code: 500, msg: "Lỗi" }));
    await expect(post("/a")).rejects.toBe("Lỗi");
    fetchMock.mockResolvedValueOnce(json({ code: 24 }));
    await expect(post("/a")).rejects.toBe(SYSTEM_BUSY_MSG);
  });

  it("账号冻结等状态码原样抛出响应", async () => {
    stubBrowser();
    const body = { code: 75, msg: "frozen" };
    fetchMock.mockResolvedValue(json(body));
    const { post } = await load();
    await expect(post("/a")).rejects.toMatchObject(body);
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
    await expect(post("/a")).rejects.toBeInstanceOf(Response);
    expect(location.href).toBe("/globalMaintenance");
    expect(store.get("globalMaintenanceTime")).toMatch(/^2026\/12\/05 \d{2}:00:00$/);
  });

  it("其他 HTTP 错误抛出响应", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({}, 503));
    const { post } = await load();
    await expect(post("/a")).rejects.toBeInstanceOf(Response);
  });
});
