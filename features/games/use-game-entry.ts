"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { create } from "zustand";
import { alertModal } from "@/features/shell/modal";
import { hasUser } from "@/lib/h5/session";
import { getGameEntry } from "./api";
import { saveStageHtml, saveStageUrl, setStagePlatform } from "./stage-store";
import type { GameEntryRes, GameItem, GameSupplier } from "./types";

type EntryConfig = {
  /** 从二级列表进入时所属的厂商 */
  parent?: GameSupplier;
  item: GameItem;
};

/** 正在请求进入游戏的地址：全局只允许一个，并显示全屏加载（GameProvider 里渲染） */
export const useGameEntryLoading = create<boolean>(() => false);

const isMobileUserAgent = () => /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

/** 这些厅不能放进 iframe，直接整页跳转 */
const NO_IFRAME_PLATFORMS = ["CMD", "AFB"];

/** PTSS 返回的是登录表单参数，拼成跳转地址 */
function ptssUrl(form: Record<string, string>) {
  const query = new URLSearchParams({
    username: form.username,
    password: form.password,
    realMode: "1",
    language: form.languageCode,
    gamecode: form.gamecode,
    clientPlatform: form.clientplatform,
    systemid: form.systemid,
    casino: "agdragon",
  });
  return `${form.domain}/integration/integrationRedirect.html?${query}`;
}

/** 进入游戏，对应 h5 的 useGameEntry */
export function useGameEntry() {
  const router = useRouter();

  /** 按接口返回的内容打开游戏：整页跳转、iframe 打开地址，或渲染厂商的启动页 */
  const open = useCallback(
    async ({ get, form, html }: GameEntryRes, config: EntryConfig) => {
      if (get) {
        saveStageUrl(get);
        if (NO_IFRAME_PLATFORMS.includes(config.item.casinoName ?? "")) window.location.href = get;
        else router.push("/h5");
        return;
      }
      if (form && (config.parent?.platform === "PTSS" || config.item.casinoName === "PTSS")) {
        saveStageUrl(ptssUrl(form as Record<string, string>));
        router.push("/h5");
        return;
      }
      if (html) {
        // 启动页模板约 40KB，用到时才加载
        const { renderHtml } = await import("./render-html");
        saveStageHtml(html, renderHtml(html));
        router.push("/h5");
      }
    },
    [router],
  );

  /** 进入游戏；alert 为 true 时接口返回的错误弹窗提示（h5 里热门游戏不提示） */
  const enterGame = useCallback(
    async (config: EntryConfig, { alert = true }: { alert?: boolean } = {}) => {
      // 未登录先去登录
      if (!hasUser()) {
        router.push("/login");
        return;
      }
      if (useGameEntryLoading.getState()) return;
      useGameEntryLoading.setState(true, true);

      const platform = config.parent?.platform || config.item.casinoName;
      setStagePlatform(platform ?? "");

      try {
        const res = await getGameEntry({
          device: isMobileUserAgent() ? "device_h5" : "device_pc",
          platform,
          gameCode: config.item.gameCode,
          gameType: config.item.gameType,
          gameCategory: config.item.gameCategory,
          homeUrl: encodeURIComponent(window.location.href),
        });
        if (res?.code === 0) {
          await open(res.data, config);
        } else if (alert) {
          const msg = (res?.data as { msg?: string } | undefined)?.msg ?? res?.msg ?? "error unknown";
          void alertModal(msg, { autoClose: 4000, closeOnMaskClick: true });
        }
      } catch (error) {
        // 登录过期由请求层统一弹窗，这里不重复提示
        if ((error as { name?: string })?.name !== "logout") {
          void alertModal(typeof error === "string" ? error : "error unknown", { autoClose: 2000 });
        }
      } finally {
        useGameEntryLoading.setState(false, true);
      }
    },
    [router, open],
  );

  return { enterGame };
}
