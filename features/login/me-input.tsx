"use client";

import { useState } from "react";
import eyeCloseImg from "@/assets/h5/common/img/eye-close.png";
import eyeOpenImg from "@/assets/h5/common/img/eye-open.png";
import styles from "./styles/me-input.module.scss";

type Props = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  /** 校验错误：用户动过输入框或提交过（validTrick 变化）后才显示 */
  errMsg?: string;
  validTrick?: number;
  /** 密码框：显示切换明文的眼睛 */
  showEye?: boolean;
  type?: string;
  autoComplete?: string;
};

/** 带自定义占位文字和错误提示的输入框，对应 h5 components/MeInput */
export function MeInput({ id, name, value, onChange, onBlur, placeholder, required, errMsg, validTrick, showEye, type, autoComplete = "on" }: Props) {
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(!showEye);

  // 提交时（validTrick 变化）显示所有错误：渲染期间比较上一次的值，避免在 effect 里 setState
  const [prevTrick, setPrevTrick] = useState(validTrick);
  if (validTrick !== prevTrick) {
    setPrevTrick(validTrick);
    if (validTrick) setTouched(true);
  }

  return (
    <div className={styles.meField}>
      <input
        id={id}
        name={name}
        className={styles.input}
        type={type ?? (visible ? "text" : "password")}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => {
          setTouched(true);
          onChange(e.target.value);
        }}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e.target.value);
        }}
      />
      {showEye && (
        <div className={styles.eye}>
          <div className={styles.svgWrap}>
            <img src={(visible ? eyeOpenImg : eyeCloseImg).src} alt="" onClick={() => setVisible(!visible)} />
          </div>
        </div>
      )}
      {errMsg && touched && <div className={styles.inputError}>{errMsg}</div>}
      {!value && !focused && (
        <div className={styles.placeholder}>
          <span>{placeholder}</span>
          {required && <span className={styles.required}>*</span>}
        </div>
      )}
    </div>
  );
}
