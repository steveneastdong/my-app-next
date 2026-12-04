"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import backMainImg from "@/assets/h5/common/img/backMain.webp";
import kefuImg from "@/assets/h5/common/img/kefu.webp";
import loginBottomBg from "@/assets/h5/common/img/login-bottom-bg.png";
import passwordSvg from "@/assets/h5/common/svg/password.svg";
import userAddSvg from "@/assets/h5/common/svg/userAdd.svg";
import usernameSvg from "@/assets/h5/common/svg/username.svg";
import { alertModal } from "@/features/shell/modal";
import { loadContacts, showServiceHelp } from "@/features/shell/service-help";
import { s3Url } from "@/lib/sports/constants";
import { getToken, setSession } from "@/lib/session";
import { LocalKey } from "@/lib/storage";
import { loginApi, syncOddsSetting, type LoginParams } from "./api";
import { showAnnouncement } from "./announcement";
import { Banner, type LoginBanner } from "./banner";
import { useGeetest } from "./geetest";
import { MeInput } from "./me-input";
import { RiskOtpModal } from "./risk-otp";
import styles from "./styles/login.module.scss";

declare global {
  interface Window {
    flutter_inappwebview?: { callHandler: (name: string, ...args: unknown[]) => void };
  }
}

/** 与 h5 utils/validator 的 check.userName / check.password 一致 */
const USERNAME_RE = /^[0-9a-zA-Z]{4,20}$/;
const PASSWORD_RE = /^[0-9a-zA-Z!~!@#$%^(&*).,?/{}]{6,15}$/;

const usernameError = (v: string) => (!v ? "Tên đăng nhập không được để trống" : !USERNAME_RE.test(v) ? "4 - 20 ký tự bao gồm chữ và số" : "");
const passwordError = (v: string) => (!v ? "Mật khẩu không được để trống" : !PASSWORD_RE.test(v) ? "6 - 15 ký tự bao gồm chữ và số" : "");

/** 打开客服链接（名字以 cskh 开头的那一个） */
async function openCskh() {
  const list = await loadContacts();
  const link = list.find((el) => el.name.startsWith("cskh"))?.link;
  if (link) window.open(link, "_blank");
}

/** 账号冻结 / 停用 / IP 受限的提示内容，对应 h5 Login handleSubmit 的 catch 分支 */
function blockedContent(code: number, data: unknown): ReactNode {
  const contact = (
    <div className={styles.errorContent}>
      Vui lòng liên hệ <i className={styles.serviceTxt}>CSKH</i> để biết thêm thông tin!
    </div>
  );
  if (code === 75) {
    return (
      <>
        <div className={styles.errorTitle}>Tài khoản của bạn đang tạm khóa đến</div>
        <div className={styles.serviceTxt}>{String(data ?? "")}</div>
        <div className={styles.errorContent}>
          do nhập sai mật khẩu nhiều lần. Vui lòng đăng nhập lại sau hoặc liên hệ <i className={styles.serviceTxt}>CSKH</i> để biết thêm
          thông tin!
        </div>
      </>
    );
  }
  if (code === 40017) {
    // h5 这里弹 IPAccessLimitModal（带复制 IP），这里简化为同样的提示 + 联系客服
    const ip = (data as { ip?: string } | null)?.ip;
    return (
      <>
        <div className={styles.errorTitle}>IP của bạn đã bị hạn chế.</div>
        {ip && <div className={styles.serviceTxt}>IP: {ip}</div>}
        {contact}
      </>
    );
  }
  return (
    <>
      <div className={styles.errorTitle}>{[15, 5012].includes(code) ? "Tài khoản của bạn đã bị vô hiệu hóa." : "IP của bạn đang tạm khóa."}</div>
      {contact}
    </>
  );
}

/**
 * 登录页 /login，对应 h5 pages/mine/Login：
 * 账号密码校验 → （后台开启时）极验人机验证 → 登录；
 * 登录返回 78 要求人机验证，77 要求设备风控 OTP；成功后同步盘口设置、回到体育页并弹出公告
 */
export function LoginView({ banners, verify }: { banners: LoginBanner[]; verify: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [validTrick, setValidTrick] = useState(0);
  const [isRemember, setIsRemember] = useState(false);
  const [rotate, setRotate] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const submitting = useRef(false);

  // 已登录直接回体育页（对应 h5 loginLoader）；带出记住的密码
  useEffect(() => {
    if (getToken()) return router.replace("/sports");
    const saved = localStorage.getItem(LocalKey.SavedPassword);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 只能在浏览器里读 localStorage
    if (saved) setPassword(saved);
    void loadContacts();
  }, [router]);

  const errUser = usernameError(username);
  const errPassword = passwordError(password);

  // 提交时读最新的输入（极验 / OTP 回调里调用时闭包可能是旧的）
  const latest = useRef({ username, password, isRemember });
  useEffect(() => {
    latest.current = { username, password, isRemember };
  });

  const captcha = useGeetest(() => void handleSubmit(true));

  async function handleSubmit(skipCheck = false) {
    setValidTrick((v) => v + 1);
    if (!skipCheck) {
      if (errUser || errPassword) return;
      if (verify) return captcha.show();
    }
    if (submitting.current) return;
    submitting.current = true;

    const { username: userName, password: pwd, isRemember: remember } = latest.current;
    const params: LoginParams = { userName, password: pwd, acctType: 6, rememberMe: remember ? 1 : 0, by: 1, loginPlatform: 1 };

    try {
      const res = await loginApi(params, captcha.getValidate());
      if (res.code !== 0) {
        if (res.code === 78 || res.code === 77) {
          // 78：需要人机验证；77：设备风控，需要 OTP
          void alertModal(res.msg, {
            autoClose: 4000,
            closeOnMaskClick: true,
            onClose: () => (res.code === 78 ? captcha.show() : setShowOtp(true)),
          });
        } else {
          void alertModal(res.msg, { autoClose: 4000, closeOnMaskClick: true });
          captcha.reset();
        }
        return;
      }

      setSession(res.data.token, res.data.uName);
      localStorage.setItem(LocalKey.AppDownloadClosed, "0");
      window.flutter_inappwebview?.callHandler("sendtoflutterToken", res.data.token);
      // 聊天室未迁移，跳过 h5 这里的聊天登录
      await syncOddsSetting().catch(() => {});
      router.replace("/sports");
      void showAnnouncement();
    } catch (error) {
      const err = error as { code?: number; data?: unknown; name?: string } | string;
      if (typeof err === "string") {
        void alertModal(err, { autoClose: 4000, closeOnMaskClick: true });
      } else if (err?.code !== undefined && [75, 100000, 5012, 15, 40017].includes(err.code)) {
        void alertModal(blockedContent(err.code, err.data), {
          confirmText: "LIÊN HỆ CSKH",
          subTitle: "THÔNG BÁO",
          hasCloseIcon: true,
          onConfirm: () => void openCskh(),
          onClose: () => captcha.reset(),
        });
      }
    } finally {
      submitting.current = false;
    }
  }

  const goRegister = () => {
    setRotate(true);
    setTimeout(() => router.push("/register"), 300);
  };

  return (
    <div className={styles.loginWrap} style={{ backgroundImage: `url(${s3Url("/common/img/login-bg.png")})` }}>
      <Banner list={banners} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
      >
        <div className={styles.loginForm}>
          <div className={styles.left}>
            <div className={styles.sportLogo}>
              <img src={s3Url("/common/img/2qLogo.png")} alt="2Q" />
            </div>
            <div className={styles.title}>ĐĂNG NHẬP</div>

            <div className={styles.list}>
              <div className={styles.item}>
                <div className={styles.svgWrap}>
                  <img src={usernameSvg.src} alt="" />
                </div>
                <div className={styles.inputWrap}>
                  <MeInput
                    type="text"
                    id="username"
                    name="username"
                    value={username}
                    validTrick={validTrick}
                    onChange={(v) => setUsername(v.toLowerCase())}
                    onBlur={(v) => setUsername(v.replace(/[^a-zA-Z0-9]/g, "").toLowerCase())}
                    placeholder="Nhập tên đăng nhập"
                    errMsg={errUser}
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className={styles.item}>
                <div className={styles.svgWrap}>
                  <img src={passwordSvg.src} alt="" />
                </div>
                <div className={styles.inputWrap}>
                  <MeInput
                    id="password"
                    name="password"
                    value={password}
                    validTrick={validTrick}
                    onChange={setPassword}
                    placeholder="Nhập mật khẩu"
                    errMsg={errPassword}
                    required
                    showEye
                    autoComplete="current-password"
                  />
                </div>
              </div>
            </div>

            <div className={styles.passwordControl}>
              <label className={`${styles.checkbox} ${isRemember ? styles.checked : ""}`}>
                <input type="checkbox" checked={isRemember} onChange={() => setIsRemember(!isRemember)} />
                <span className={styles.checkboxIcon} />
                <span className={styles.checkboxContent}>Nhớ mật khẩu</span>
              </label>
              {/* 找回密码未迁移：h5 在这里打开找回密码 / 在线客服弹窗，暂时打开客服 */}
              <div className={styles.forgetPassword} onClick={showServiceHelp}>
                Quên mật khẩu?
              </div>
            </div>

            <div ref={captcha.containerRef} />

            <button type="submit" className={styles.handleSubmit}>
              ĐĂNG NHẬP
            </button>
          </div>

          <div className={styles.right}>
            <div className={styles.userAdd}>
              <img src={userAddSvg.src} alt="" />
            </div>
            <div className={styles.rightTitleWrap}>
              <div className={styles.rightTitle} onClick={goRegister}>
                ĐĂNG KÝ
              </div>
            </div>
          </div>
        </div>
      </form>

      <div className={styles.concactUs}>
        <div className={styles.concactItem} onClick={() => router.push("/sports")}>
          <div className={styles.backMain}>
            <img src={backMainImg.src} alt="" />
          </div>
          <span className={styles.title}>VỀ TRANG CHỦ</span>
        </div>
        <div className={styles.concactItem} onClick={showServiceHelp}>
          <div className={styles.kefu}>
            <img src={kefuImg.src} alt="" />
          </div>
          <span className={styles.title}>LIÊN HỆ CSKH</span>
        </div>
      </div>

      <div className={styles.boxSwipers}>
        <img className={`${styles.swiperImg} ${rotate ? styles.rotate : ""}`} src={loginBottomBg.src} alt="" />
      </div>

      {showOtp && (
        <RiskOtpModal
          onClose={() => setShowOtp(false)}
          onSuccess={() => {
            setShowOtp(false);
            void handleSubmit(true);
          }}
        />
      )}
    </div>
  );
}
