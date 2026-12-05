import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function stubBrowser(fbUrl: string | null = "https://fb.test") {
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  const storage = (m: Map<string, string>) => ({
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
  });
  if (fbUrl) local.set("fbMatchApiUrl", fbUrl);
  vi.stubGlobal("localStorage", storage(local));
  vi.stubGlobal("sessionStorage", storage(session));
  const location = { pathname: "/sports", href: "https://h5.test/sports" };
  vi.stubGlobal("location", location);
  vi.stubGlobal("window", { localStorage: globalThis.localStorage, dispatchEvent: () => true });
  return { session, location };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function load() {
  vi.resetModules();
  return import("./fb-api");
}

describe("fbPost", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock));
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("成功时返回响应，请求发到 FB 服务地址", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 0, data: 1 }));
    const { fbPost } = await load();
    await expect(fbPost("/v1/x", { a: 1 })).resolves.toEqual({ code: 0, data: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe("https://fb.test/v1/x");
  });

  it("取不到 FB 服务地址时抛出 network", async () => {
    stubBrowser(null);
    fetchMock.mockResolvedValue(json({ code: 1, data: null }));
    const { fbPost } = await load();
    await expect(fbPost("/v1/x", {})).rejects.toMatchObject({ name: "ApiError", kind: "network" });
  });

  it("HTTP 错误抛出 http，带上状态码", async () => {
    stubBrowser();
    fetchMock.mockResolvedValue(json({}, 502));
    const { fbPost } = await load();
    await expect(fbPost("/v1/x", {})).rejects.toMatchObject({ name: "ApiError", kind: "http", status: 502 });
  });

  it("体育维护（code 8）记下标记、跳维护页并抛出 maintenance", async () => {
    const { session, location } = stubBrowser();
    fetchMock.mockResolvedValue(json({ code: 8 }));
    const { fbPost } = await load();
    await expect(fbPost("/v1/x", {})).rejects.toMatchObject({ name: "ApiError", kind: "maintenance", code: 8 });
    expect(location.href).toBe("/sportMaintenance");
    expect(session.get("isMaintaining")).toBe("true");
  });

  it.each([14009, 14010])("FB 令牌失效（code %i）去刷新令牌并抛出 fb-token", async (code) => {
    stubBrowser();
    fetchMock.mockImplementation(async (url) => (String(url).startsWith("https://fb.test") ? json({ code }) : json({ code: 0, data: { token: "t" } })));
    const { fbPost } = await load();
    await expect(fbPost("/v1/x", {})).rejects.toMatchObject({ name: "ApiError", kind: "fb-token", code });
    expect(fetchMock.mock.calls.some(([url]) => url === "/member/v1/match/refreshToken")).toBe(true);
  });
});
