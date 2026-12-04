import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** server.ts 在加载时读取 APP_PROXY_MEMBER，每个用例按需设置后重新加载 */
async function load(member: string | undefined) {
  vi.resetModules();
  vi.stubEnv("APP_PROXY_MEMBER", member);
  return import("./server");
}

describe("serverPost / serverGet", () => {
  const fetchMock = vi.fn<typeof fetch>();
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("成功时返回 data，按配置的后端地址发 POST", async () => {
    fetchMock.mockResolvedValue(json({ code: 0, data: { a: 1 } }));
    const { serverPost } = await load("https://api.test/");
    await expect(serverPost("/x", { q: 1 })).resolves.toEqual({ a: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/member/x");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ q: 1 }));
    expect(new Headers(init?.headers).get("Content-Type")).toBe("application/json");
  });

  it("GET 不带请求体", async () => {
    fetchMock.mockResolvedValue(json({ code: 0, data: [1] }));
    const { serverGet } = await load("https://api.test");
    await expect(serverGet("/y")).resolves.toEqual([1]);
    expect(fetchMock.mock.calls[0][1]?.method).toBe("GET");
    expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
  });

  it("非零 code、HTTP 错误、网络异常都返回 null 并记日志", async () => {
    const { serverPost } = await load("https://api.test");
    fetchMock.mockResolvedValueOnce(json({ code: 7, msg: "bad" }));
    fetchMock.mockResolvedValueOnce(json({}, 502));
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(serverPost("/a")).resolves.toBeNull();
    await expect(serverPost("/b")).resolves.toBeNull();
    await expect(serverPost("/c")).resolves.toBeNull();
    const logs = errorSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(logs[0]).toContain("/a");
    expect(logs[0]).toContain("code 7 bad");
    expect(logs[1]).toContain("HTTP 502");
    expect(logs[2]).toContain("TypeError: fetch failed");
  });

  it("未配置后端地址时不请求，只警告一次", async () => {
    const { serverPost, serverGet } = await load(undefined);
    await expect(serverPost("/a")).resolves.toBeNull();
    await expect(serverGet("/b")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});
