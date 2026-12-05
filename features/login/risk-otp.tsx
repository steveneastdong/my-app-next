"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import closeImg from "@/assets/h5/common/img/close.png";
import warningRedImg from "@/assets/h5/common/img/warningRed.png";
import warningSvg from "@/assets/h5/common/svg/warning.svg";
import { busyMessage } from "@/lib/api-error";
import { alertModal } from "@/ui/modal";
import type { ApiResult } from "@/lib/types";
import { getUserName } from "@/lib/session";
import { checkRiskOtpApi, sendRiskOtpApi } from "./core/api";
import styles from "./risk-otp.module.scss";

const OTP_LENGTH = 6;
const EMPTY = () => Array<string>(OTP_LENGTH).fill("");
/** 验证码 5 分钟内不能重发：按上次发送时间算剩余秒数 */
const remainingSeconds = (sentAt: number) => Math.ceil((300_000 - (Date.now() - sentAt)) / 1000);

/**
 * 设备风控 OTP 校验（登录返回 77 时弹出），对应 h5 components/RiskOtpModal：
 * 打开即发送验证码，填满 6 位自动校验，通过后继续登录
 */
export function RiskOtpModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [verificationType, setVerificationType] = useState("email");
  const [verificationVal, setVerificationVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [otp, setOtp] = useState(EMPTY);
  const [hideError, setHideError] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const loadingRef = useRef(false);

  const clearOtpInput = () => {
    setOtp(EMPTY());
    setHideError(false);
    inputRefs.current[0]?.focus();
  };

  // 倒计时，归零时提示可以重新发送
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => {
      if (seconds === 1) {
        setErrMsg("Chưa nhận được mã OTP? Bấm gửi lại mã");
        clearOtpInput();
      }
      setSeconds(seconds - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleError = (err: ApiResult<unknown>) => {
    clearOtpInput();
    if (err.code === 80) {
      // 发送过于频繁：按后端给的上次发送时间继续倒计时
      void alertModal("Giới hạn hệ thống", { icon: <img src={warningSvg.src} alt="" />, subTitle: "THÔNG BÁO", autoClose: 5000 });
      setSeconds(remainingSeconds(Number(err.data)));
    } else {
      setErrMsg(err.msg ?? "");
    }
  };

  const sendOtp = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setErrMsg("");
    try {
      const res = await sendRiskOtpApi(new URLSearchParams({ userName: getUserName() ?? "" }));
      if (res.code === 0) {
        setVerificationType(res.data[0]);
        setVerificationVal(res.data[3]);
        setSeconds(300);
      } else {
        handleError(res);
      }
    } catch (error) {
      setErrMsg(busyMessage(error) ?? "");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  const checkOtp = async (code: string) => {
    try {
      const res = await checkRiskOtpApi(new URLSearchParams({ userName: getUserName() ?? "", inputOtp: code }));
      if (res.code === 0) onSuccess();
      else handleError(res);
    } catch {}
  };

  // 打开时发送一次验证码
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void sendOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    setHideError(true);
    if (value && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
    if (next.every((v) => v !== "")) void checkOtp(next.join(""));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key !== "Backspace") return;
    if (otp[index] === "") {
      if (index > 0) inputRefs.current[index - 1]?.focus();
    } else {
      const next = [...otp];
      next[index] = "";
      setOtp(next);
      if (next.every((v) => v === "")) setHideError(false);
    }
  };

  const showErr = !!errMsg && !hideError;
  const errNode = (
    <div className={styles.errMsg}>
      <div className={styles.iconError}>
        <img src={warningRedImg.src} alt="" />
      </div>
      <span className={styles.errText}>{errMsg}</span>
    </div>
  );

  return (
    <div className={styles.mask}>
      <div className={styles.body}>
        <div className={styles.riskModalContainer}>
          <div className={styles.closeBtn} onClick={onClose}>
            <img src={closeImg.src} alt="close" />
          </div>
          <div className={styles.icon}>
            <img src={warningSvg.src} alt="" />
          </div>
          {verificationType === "phone" && (
            <>
              <div className={styles.title}>XÁC THỰC OTP</div>
              <div className={styles.text}>
                <span>Hệ thống sẽ gửi</span>
                <span className={styles.mainColorStyle}> mã OTP </span>
                <span> đến số điện thoại </span>
                <span className={styles.mainColorStyle}>{verificationVal}</span>
                <span>. Vui lòng kiểm tra và nhập mã.</span>
              </div>
            </>
          )}
          {verificationType === "email" && (
            <>
              <div className={styles.title}>XÁC THỰC EMAIL</div>
              <div className={styles.text}>
                <p>
                  <span>Hệ thống sẽ gửi</span>
                  <span className={styles.mainColorStyle}> mã OTP </span>
                  <span>đến email </span>
                </p>
                <span className={styles.mainColorStyle}>{verificationVal}</span>
                <span>. Vui lòng nhập mã.</span>
              </div>
            </>
          )}
          <div className={styles.container}>
            <div className={styles.inputTime}>
              <div className={styles.inputWrap}>
                {otp.map((v, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    className={styles.inputItem}
                    type="number"
                    inputMode="numeric"
                    value={v}
                    onChange={(e) => handleInputChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                  />
                ))}
              </div>
              <div
                className={styles.timeButton}
                style={{ background: seconds > 0 || loading ? "#C5C5C5" : "#3075F2" }}
                onClick={() => {
                  if (seconds > 0) return;
                  clearOtpInput();
                  void sendOtp();
                }}
              >
                <span>{seconds > 0 ? `${seconds}s` : "Gửi"}</span>
              </div>
            </div>
            {/* 手机验证时错误行始终占位，邮箱验证时有错误才显示 */}
            {verificationType === "phone" && <div style={{ opacity: showErr ? 1 : 0 }}>{errNode}</div>}
            {verificationType === "email" && showErr && errNode}
          </div>
          {verificationType === "email" && (
            <div className={styles.emailTip}>
              <p>Lưu ý: Vui lòng kiểm tra ở các mục CHÍNH,</p>
              <p>QUẢNG CÁO, THƯ RÁC.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
