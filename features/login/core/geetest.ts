"use client";

import { useEffect, useRef } from "react";
import type { CaptchaResult } from "./api";

/** 极验 v4 实例上用到的方法 */
type Captcha = {
  appendTo: (el: HTMLElement) => void;
  showCaptcha: () => void;
  getValidate: () => CaptchaResult | false | undefined;
  reset: () => void;
  destroy: () => void;
  onSuccess: (cb: () => void) => void;
  onError: (cb: (e: unknown) => void) => void;
};

declare global {
  interface Window {
    initGeetest4?: (config: Record<string, unknown>, cb: (captcha: Captcha) => void) => void;
  }
}

const SDK_URL = "https://static.geetest.com/v4/gt4.js";
let sdkLoading: Promise<void> | null = null;

/** h5 在 index.html 里全局引入 SDK，这里在登录页按需加载一次 */
function loadSdk() {
  if (window.initGeetest4) return Promise.resolve();
  sdkLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      sdkLoading = null;
      reject(new Error("Failed to load GeeTest v4 SDK"));
    };
    document.head.appendChild(s);
  });
  return sdkLoading;
}

/** 与 h5 Login 的 configRef 一致：bind 模式，由代码调用 showCaptcha 弹出 */
const CONFIG = {
  captchaId: "8ee6f643518b02191b83e11a73c2520c",
  language: "vie",
  product: "bind",
  protocol: "https://",
  mask: { outside: false, bgColor: "#0000004d" },
};

/**
 * 极验人机验证，对应 h5 components/GeetestCaptcha + utils/useGeetest4：
 * 验证通过后调用 onSuccess（h5 在这里直接继续登录）
 */
export function useGeetest(onSuccess: () => void) {
  const containerRef = useRef<HTMLDivElement>(null);
  const captchaRef = useRef<Captcha | null>(null);
  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  });

  useEffect(() => {
    let mounted = true;
    loadSdk()
      .then(() => {
        window.initGeetest4?.({ ...CONFIG }, (captcha) => {
          if (!mounted) return captcha.destroy();
          captchaRef.current = captcha;
          if (containerRef.current) captcha.appendTo(containerRef.current);
          captcha.onSuccess(() => onSuccessRef.current());
          captcha.onError((e) => console.log(e));
        });
      })
      .catch((e) => console.error(e));
    return () => {
      mounted = false;
      try {
        captchaRef.current?.destroy();
      } catch {}
      captchaRef.current = null;
    };
  }, []);

  return {
    containerRef,
    show: () => captchaRef.current?.showCaptcha(),
    reset: () => captchaRef.current?.reset(),
    getValidate: (): CaptchaResult => captchaRef.current?.getValidate() || {},
  };
}
