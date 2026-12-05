"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import iconAlert from "../assets/icon-alert.png";
import iconInformation from "../assets/icon-information.png";
import iconAnimationSvg from "../assets/icon-animation.svg";
import iconVideoSvg from "../assets/icon-video.svg";
import { alertModal } from "@/ui/modal";
import { COMPANY_LOGO } from "@/domain/sports/constants";
import { useSession } from "@/lib/session";
import { matchVideoStatistics } from "../core/api";
import { MatchStatus, ScoreType } from "../core/constants";
import { useDetail } from "../core/context";
import styles from "./match-info.module.scss";
import { MatchStatusView } from "./match-status";
import { FloatPlayer, InlinePlayer, type IframeState } from "./players";
import { ScorePeriods } from "./score-periods";

/** 视频观看时长统计：看满 10、15、45、60、90 秒各报一次（h5 的文案写的是分钟，实际按秒计时，照搬） */
const STAT_INTERVALS = [
  { time: 10_000, statInterval: "TEN_MIN" },
  { time: 15_000, statInterval: "FIFTEEN_MIN" },
  { time: 45_000, statInterval: "FORTY_FIVE_MIN" },
  { time: 60_000, statInterval: "SIXTY_MIN" },
  { time: 90_000, statInterval: "NINETY_MIN" },
];

/** 比分区：两队、比分、视频 / 动画入口、免责声明、逐节比分，对应 h5 SportDetail/components/MatchInfo（主播直播部分未迁移） */
export function MatchInfo() {
  const router = useRouter();
  const { isLogin } = useSession();
  const { data } = useDetail();
  const [iframe, setIframe] = useState<IframeState>();
  const [floating, setFloating] = useState(false);
  const [showPopover, setShowPopover] = useState(false);
  const btnInfoRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const red = data.nsg?.find((el) => el.tyg === ScoreType.RedCard)?.sc ?? [];
  const yellow = data.nsg?.find((el) => el.tyg === ScoreType.YellowCard)?.sc ?? [];

  // 点 i 图标开关免责声明，点其他地方关闭
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnInfoRef.current?.contains(target)) setShowPopover((v) => !v);
      else if (!popoverRef.current?.contains(target)) setShowPopover(false);
    };
    document.body.addEventListener("click", onClick);
    return () => document.body.removeEventListener("click", onClick);
  }, []);

  // 已登录看比赛视频时上报观看时长；未登录也能看，但上报接口需要登录，所以不报
  const statsKey = iframe?.type === "video" && data.ms !== MatchStatus.NotStarted && isLogin ? iframe.url : null;
  const statsRef = useRef(data);
  useEffect(() => {
    statsRef.current = data;
  }, [data]);
  useEffect(() => {
    if (!statsKey) return;
    const timers = STAT_INTERVALS.map((interval) =>
      setTimeout(() => {
        const d = statsRef.current;
        void matchVideoStatistics({
          videoType: 0,
          sportId: d.sid,
          lgId: d.lg.id,
          lgName: d.lg.na,
          matchId: d.id,
          matchName: `${d.ts[0]?.na} vs ${d.ts[1]?.na}`,
          btTime: d.bt,
          dataType: 1,
          statInterval: interval.statInterval,
        });
      }, interval.time),
    );
    return () => timers.forEach(clearTimeout);
  }, [statsKey]);

  const hideIframe = () => {
    setIframe(undefined);
    setFloating(false);
  };

  // 离开详情页时关闭播放器：Next 不卸载离开的页面，而是用 <Activity> 隐藏（display: none），
  // 播放器 iframe 留在页面里会继续播放。页面被隐藏时这里的 cleanup 会执行：
  // 先清空 iframe 地址立即停止播放，再重置状态，回到页面时显示比分而不是播放器
  const playerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = playerRef.current;
    return () => {
      root?.querySelectorAll("iframe, video").forEach((el) => {
        if (el instanceof HTMLIFrameElement) el.src = "about:blank";
        else if (el instanceof HTMLVideoElement) el.pause();
      });
      setIframe(undefined);
      setFloating(false);
    };
  }, []);

  if (iframe && !floating) {
    return (
      <div ref={playerRef}>
        <div id="J_matchInfo">
          <InlinePlayer {...iframe} onClose={hideIframe} onFloat={() => setFloating(true)} />
        </div>
      </div>
    );
  }

  const showVideo = !!data.vs?.have;
  const showAnimation = !!data.as?.length;

  /** 未开赛不能看视频（播赛前引导视频）和动画 */
  const checkStarted = (type: IframeState["type"]) => {
    if (type === "video" && data.ms === MatchStatus.NotStarted) return true;
    if (data.ms !== MatchStatus.Live) {
      void alertModal("Trận đấu chưa bắt đầu", { icon: <img src={iconAlert.src} alt="" />, autoClose: 1500 });
      return false;
    }
    return true;
  };

  // 有意和 h5 不同：h5 未登录点视频会跳登录页，这里按需求改成未登录也能看。
  // 视频地址来自 FB 数据源，未登录时同样会下发；动画入口仍和 h5 一样要登录
  const openVideo = () => {
    if (!checkStarted("video")) return;
    let url = data.vs?.m3u8SD || data.vs?.m3u8HD || data.vs?.flvSD || "";
    if (data.vs?.sourceType !== -1) {
      url = `${data.vs?.web}?liveUrl=${encodeURIComponent(url)}&isMobile=true&mute=Tắt tiếng&cancel_mute=Bật âm thanh&open_pip=Trình phát hình trong hình&fullscreen_text=%20&cancel_fullscreen_text=%20`;
    }
    setIframe({ type: "video", url });
  };

  const openAnimation = () => {
    if (!isLogin) return router.push("/login");
    if (!checkStarted("animation")) return;
    setIframe({ type: "animation", url: `${data.as?.[0]}&language=vi&tabs=bottom` });
  };

  const team = (i: 0 | 1) => {
    const t = data.ts[i];
    return (
      <div className={`${styles.team} ${i ? styles.away : styles.home}`}>
        <div className={styles.logo} style={{ backgroundImage: `url(${t?.lurl || COMPANY_LOGO})` }} />
        <div className={styles.name}>{t?.na}</div>
        <div className={styles.cards}>
          {!!yellow[i] && <div className={styles.yellow}>{yellow[i]}</div>}
          {!!red[i] && <div className={styles.red}>{red[i]}</div>}
        </div>
      </div>
    );
  };

  return (
    <div ref={playerRef}>
      <div className={styles.matchInfo} id="J_matchInfo">
        <div className={styles.parties}>
          {team(0)}
          <MatchStatusView />
          {team(1)}
        </div>

        <div className={styles.buttons}>
          {showVideo && (
            <div className={styles.item} onClick={openVideo}>
              <div className={styles.icon}>
                <img src={iconVideoSvg.src} alt="" />
              </div>
              <div className={styles.text}>VIDEO</div>
            </div>
          )}
          {showAnimation && (
            <div className={styles.item} onClick={openAnimation}>
              <div className={styles.icon}>
                <img src={iconAnimationSvg.src} alt="" />
              </div>
              <div className={styles.text}>Mô phỏng</div>
            </div>
          )}
          {!showVideo && !showAnimation && (
            <div className={styles.item}>
              <div className={styles.icon}>
                <img src={iconVideoSvg.src} alt="" />
              </div>
              <div className={styles.text}>Không có phát sóng trực tiếp</div>
            </div>
          )}
        </div>

        <div className={styles.information}>
          <div className={styles.button} ref={btnInfoRef}>
            <img src={iconInformation.src} alt="" />
          </div>
          {showPopover && (
            <div className={styles.popoverInfo} ref={popoverRef}>
              <div className={styles.container}>
                <div>
                  <strong>Tuyên bố miễn trừ trách nhiệm:</strong>
                </div>
                <div>
                  Thể thao 2Q sẽ cung cấp cho Hội viên dữ liệu sự kiện và chương trình phát sóng trực tiếp để tham khảo. Tất cả các cược sẽ được giải quyết dựa trên tỷ số chính
                  xác được hiển thị trên phiếu cược tại thời điểm đặt cược.
                </div>
                <div>
                  Thể thao 2Q luôn cố gắng đảm bảo tính chính xác và kịp thời của nội dung hiển thị; nếu có bất kỳ sai lệch nào, Thể thao 2Q sẽ có quyền giải thích cuối cùng.
                </div>
              </div>
              <div className={styles.arrow} />
            </div>
          )}
        </div>

        <ScorePeriods />
      </div>
      {iframe && floating && (
        <FloatPlayer
          {...iframe}
          onClose={hideIframe}
          onExit={() => {
            window.scrollTo({ left: 0, top: 0, behavior: "smooth" });
            setFloating(false);
          }}
        />
      )}
    </div>
  );
}
