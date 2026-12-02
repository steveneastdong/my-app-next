"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { alertModal } from "@/features/shell/modal";
import { hasUser } from "@/lib/h5/session";
import { getGameEntry } from "./api";
import { useGameContext } from "./context";
import { renderHtml } from "./render-html";
import type { GameEntryRes, GameItem, GameSupplier } from "./types";

type EntryConfig = {
  /** 从二级列表进入时所属的厂商 */
  parent?: GameSupplier;
  item: GameItem;
};

/** 游戏容器页（/h5）从这里读取要打开的内容 */
export const GAME_URL_KEY = "__gameUrl";
export const GAME_HTML_KEY = "__gameHtml";

const isMobileUserAgent = () => /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

/** 这些厅不能放进 iframe，直接整页跳转 */
const NO_IFRAME_PLATFORMS = ["CMD", "AFB"];

/** 进入游戏，对应 h5 的 useGameEntry。返回 Error 时由调用方决定是否提示 */
export function useGameEntry() {
  const router = useRouter();
  const { setGameEntryLoading } = useGameContext();
  const pending = useRef(false);

  const openStage = useCallback(
    (kind: "url" | "html", value: string) => {
      localStorage.setItem(GAME_URL_KEY, value);
      if (kind === "html") sessionStorage.setItem(GAME_HTML_KEY, renderHtml(value));
      else sessionStorage.removeItem(GAME_HTML_KEY);
      router.push("/h5");
    },
    [router],
  );

  const handleGameUrl = useCallback(
    ({ get, form, html }: GameEntryRes, config: EntryConfig) => {
      if (get) {
        if (NO_IFRAME_PLATFORMS.includes(config.item.casinoName ?? "")) {
          localStorage.setItem(GAME_URL_KEY, get);
          window.location.href = get;
          return;
        }
        openStage("url", get);
        return;
      }
      if (form && (config.parent?.platform === "PTSS" || config.item.casinoName === "PTSS")) {
        const { domain, username, password, languageCode, gamecode, clientplatform, systemid } = form as Record<string, string>;
        const query = `username=${username}&password=${password}&realMode=1&language=${languageCode}&gamecode=${gamecode}&clientPlatform=${clientplatform}&systemid=${systemid}&casino=agdragon`;
        openStage("url", `${domain}/integration/integrationRedirect.html?${query}`);
        return;
      }
      if (html) openStage("html", html);
    },
    [openStage],
  );

  const doGameEntry = useCallback(
    async (config: EntryConfig): Promise<true | Error | undefined> => {
      // 未登录先去登录
      if (!hasUser()) {
        router.push("/login");
        return;
      }
      if (pending.current) return;
      pending.current = true;
      setGameEntryLoading(true);

      const platform = config.parent?.platform || config.item.casinoName;
      localStorage.setItem("platform", platform ?? "");

      try {
        const res = await getGameEntry({
          device: isMobileUserAgent() ? "device_h5" : "device_pc",
          platform,
          gameCode: config.item.gameCode,
          gameType: config.item.gameType,
          gameCategory: config.item.gameCategory,
          homeUrl: encodeURIComponent(window.location.href),
        });
        if (res?.code !== 0) {
          const data = res?.data as { msg?: string } | undefined;
          return new Error(data?.msg ?? res?.msg ?? "error unknown");
        }
        handleGameUrl(res.data, config);
        return true;
      } catch (error) {
        // 登录过期由请求层统一弹窗，这里不重复提示
        if ((error as { name?: string })?.name !== "logout") {
          void alertModal(typeof error === "string" ? error : "error unknown", { autoClose: 2000 });
        }
        return;
      } finally {
        pending.current = false;
        setGameEntryLoading(false);
      }
    },
    [router, setGameEntryLoading, handleGameUrl],
  );

  return { doGameEntry };
}
