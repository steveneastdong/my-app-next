import { connection, type NextRequest } from "next/server";

/**
 * 部署连通性检查：/api/health?token=...
 *
 * 用来确认部署环境（如 Vercel）能否正常访问后端，返回：
 * - 服务端直连后端接口（页面渲染、构建时走的路径）是否成功、耗时多少
 * - 经本站 /member、/file 转发访问后端（浏览器走的路径）是否成功
 * - 服务器所在区域、出口 IP（给后端加白名单用）
 * - 本次请求带到服务器的客户端 IP 相关请求头（确认后端能否拿到用户真实 IP）
 *
 * 结果里有后端域名和服务器出口 IP，生产环境必须配置环境变量 HEALTH_CHECK_TOKEN 并在地址里带上 token；
 * 未配置时只在本地开发（next dev）可用，其余情况返回 404。
 */

const TIMEOUT = 10_000;

type Check = { ok: boolean; ms: number; status?: number; code?: number; msg?: string; error?: string };

const trim = (url?: string) => url?.replace(/\/$/, "");

async function timed(run: () => Promise<Omit<Check, "ms">>): Promise<Check> {
  const start = Date.now();
  try {
    return { ...(await run()), ms: Date.now() - start };
  } catch (err) {
    const e = err as Error;
    return { ok: false, ms: Date.now() - start, error: `${e.name}: ${e.message}` };
  }
}

/** POST 会员接口，按后端约定 code === 0 视为成功 */
async function checkApi(url: string, body: unknown, headers: HeadersInit = {}) {
  let data: unknown = null;
  const result = await timed(async () => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept-Language": "vi-VN,vi;", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { code?: number; msg?: string; data?: unknown };
      data = json.data;
      return { ok: res.ok && json.code === 0, status: res.status, code: json.code, msg: json.msg };
    } catch {
      // 不是 JSON：多半被防火墙 / 人机验证页拦截，截取开头便于判断
      return { ok: false, status: res.status, error: `非 JSON 响应：${text.slice(0, 120)}` };
    }
  });
  return { result, data };
}

/** 请求图片等静态文件，只看状态码 */
function checkFile(url: string, headers: HeadersInit = {}) {
  return timed(async () => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
    await res.body?.cancel();
    return { ok: res.ok, status: res.status, msg: res.headers.get("content-type") ?? undefined };
  });
}

export async function GET(request: NextRequest) {
  // 必须每次请求时执行：否则未配置 token 时构建会把 404 预渲染成静态结果
  await connection();
  const expected = process.env.HEALTH_CHECK_TOKEN;
  const allowed = expected
    ? request.nextUrl.searchParams.get("token") === expected
    : process.env.NODE_ENV === "development";
  if (!allowed) return new Response("Not Found", { status: 404 });

  const member = trim(process.env.APP_PROXY_MEMBER);
  const files = trim(process.env.APP_FILE_URL);
  const origin = request.nextUrl.origin;

  // 访问本站转发路径时带上原请求的 cookie，兼容 Vercel 预览部署的访问保护
  const selfHeaders: Record<string, string> = {};
  const cookie = request.headers.get("cookie");
  if (cookie) selfHeaders.cookie = cookie;
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    selfHeaders["x-vercel-protection-bypass"] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }

  const menuBody = { companyAcct: "2QQ", gameDevice: "2" };
  const bannerBody = { bannerType: 1, deviceType: 1, page: 1, size: 1 };

  const [menu, banner, preview, proxyBanner, outboundIp] = await Promise.all([
    member ? checkApi(`${member}/member/casino/third/casino/getGameMenu`, menuBody) : null,
    member ? checkApi(`${member}/member/system/getBannerList`, bannerBody) : null,
    member ? checkApi(`${member}/member/system/app/appPreview/list`, {}) : null,
    checkApi(`${origin}/member/system/getBannerList`, bannerBody, selfHeaders),
    timed(async () => {
      const res = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(5_000), cache: "no-store" });
      const json = (await res.json()) as { ip?: string };
      return { ok: res.ok, status: res.status, msg: json.ip };
    }),
  ]);

  // 用后端返回的第一张图片测试文件访问（直连文件域名 + 经本站 /file 转发）
  const picUrl = (preview?.data as { picUrl?: string }[] | null)?.[0]?.picUrl;
  const [fileDirect, fileProxy] = await Promise.all([
    files && picUrl ? checkFile(`${files}${picUrl}`) : null,
    picUrl ? checkFile(`${origin}/file${picUrl}`, selfHeaders) : null,
  ]);

  const checks = {
    "服务端直连-游戏菜单": menu?.result ?? null,
    "服务端直连-Banner": banner?.result ?? null,
    "服务端直连-Logo列表": preview?.result ?? null,
    "本站转发-Banner(/member)": proxyBanner.result,
    "服务端直连-图片": fileDirect,
    "本站转发-图片(/file)": fileProxy,
  };

  const body = {
    ok: Object.values(checks).every((c) => c?.ok),
    time: new Date().toISOString(),
    env: {
      APP_PROXY_MEMBER: member ?? "（未配置）",
      APP_FILE_URL: files ?? "（未配置）",
      vercelEnv: process.env.VERCEL_ENV ?? null,
      region: process.env.VERCEL_REGION ?? null,
    },
    // 服务器访问外网时的出口 IP（如后端需要白名单）
    outboundIp: outboundIp.ok ? outboundIp.msg : outboundIp,
    checks,
    // 本次请求到达服务器时带的客户端 IP 相关请求头：经本站转发到后端时，后端能拿到的就是这些
    clientHeaders: Object.fromEntries(
      ["x-forwarded-for", "x-real-ip", "x-vercel-forwarded-for", "x-vercel-ip-country", "cf-connecting-ip"].map((k) => [
        k,
        request.headers.get(k),
      ]),
    ),
  };

  return Response.json(body, { status: body.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
