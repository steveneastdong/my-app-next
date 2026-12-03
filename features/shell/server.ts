import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverPost } from "@/lib/h5/server";
import type { Pagination } from "@/lib/h5/types";

export type Notice = { id: string; radioTxt: string };

export type ShellData = {
  /** 页头 logo 图片路径 */
  logoUrl: string | null;
  /** 跑马灯公告 */
  notices: Notice[];
  /** 底部导航 Live 入口的外部直播地址 */
  liveUrl: string | null;
  /** 赛前引导视频（视频地址或 Cloudflare Stream 的视频 id），赛事详情页未开赛时播放 */
  liveGuideVideo: string | null;
  /** 登录页顶部轮播图 */
  loginBanners: { id: number; picUrl: string }[];
  /** 后台开启登录人机验证（login_verify_flag） */
  loginVerify: boolean;
};

/** 页头、底部导航用到的公开数据：都不依赖登录态，服务端取数并缓存几分钟 */
export async function getShellData(): Promise<ShellData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("h5-shell");

  const [banners, marquee, config] = await Promise.all([
    serverPost<{ id: number; picUrl: string; isMain: number; type: number }[]>("/system/app/appPreview/list"),
    serverPost<Pagination<Notice>>("/system/getMarqueeList", { page: 1, size: 50 }),
    serverPost<{ configKey: string; configValue: string }[]>("/member/configure/list"),
  ]);

  return {
    logoUrl: banners?.find((it) => it.isMain == 1 && it.type == 1)?.picUrl ?? null,
    notices: (marquee?.list ?? []).map(({ id, radioTxt }) => ({ id, radioTxt })),
    liveUrl: config?.find((it) => it.configKey === "external_live_link")?.configValue || null,
    liveGuideVideo: config?.find((it) => it.configKey === "live_guide_video")?.configValue || null,
    loginBanners: (banners ?? []).filter((it) => it.isMain == 3 && it.type == 1).map(({ id, picUrl }) => ({ id, picUrl })),
    loginVerify: config?.find((it) => it.configKey === "login_verify_flag")?.configValue == "1",
  };
}
