import loadingImg from "@/assets/h5/common/loading.webp";
import styles from "./loading.module.scss";

/** 全屏加载动画。dark=true 时为半透明黑底（进入游戏中），否则为白底（页面数据加载中） */
export function FullPageLoading({ dark = false }: { dark?: boolean }) {
  return (
    <div className={dark ? styles.spinnerBox : styles.mask}>
      <img className={styles.loadingImg} src={loadingImg.src} alt="loading" />
    </div>
  );
}
