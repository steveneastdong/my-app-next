"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import fireSvg from "@/assets/h5/common/svg/fire.svg";
import iconAlert from "@/assets/h5/sports/img/icon-alert.png";
import iconInformation from "@/assets/h5/sports/img/icon-information.png";
import buttonCloseSvg from "@/assets/h5/sports/svg/button-close.svg";
import floatExitSvg from "@/assets/h5/sports/svg/float-exit.svg";
import iconAnimationSvg from "@/assets/h5/sports/svg/icon-animation.svg";
import iconCornerSvg from "@/assets/h5/sports/svg/icon-corner.svg";
import iconFloatWindowSvg from "@/assets/h5/sports/svg/icon-float-window.svg";
import iconHtSvg from "@/assets/h5/sports/svg/icon-ht.svg";
import iconVideoSvg from "@/assets/h5/sports/svg/icon-video.svg";
import { alertModal } from "@/features/shell/modal";
import { COMPANY_LOGO } from "@/features/sports/core/constants";
import { useHydrated } from "@/lib/h5/hooks";
import { formatBeginTime } from "@/features/sports/core/utils";
import { useSession } from "@/lib/h5/session";
import { matchVideoStatistics } from "./api";
import { getScores, MatchStatus, NO_TOTAL_SPORTS, SCORE_PERIODS, ScoreType } from "./constants";
import { useDetail } from "./context";
import { MatchClockTimer } from "./timer";
import styles from "./styles/match-info.module.scss";

type IframeState = { url: string; type: "animation" | "video" };

/** 两队中间：比赛阶段 + 时钟 + 比分（进行中 / 已结束），或开赛时间 + VS（未开赛） */
function MatchStatusView() {
  const { data, language } = useDetail();
  const hydrated = useHydrated();
  const { showing, sub, corner, firstHalf } = getScores(data);
  const diff = (showing[0] ?? 0) - (showing[1] ?? 0);

  if (data.ms === MatchStatus.Live || data.ms === MatchStatus.Ended) {
    return (
      <div className={styles.status}>
        {data.ms === MatchStatus.Live && (
          <div className={styles.period}>
            <span>{data.mc?.pe != null ? language?.matchPeriod[data.mc.pe] : ""}</span>
            {!!data.mc?.s && (
              <span className={styles.time}>
                <MatchClockTimer mc={data.mc} />
              </span>
            )}
          </div>
        )}
        {data.ms === MatchStatus.Ended && (
          <div className={styles.period}>
            <span>{language?.matchStatus[data.ms]}</span>
          </div>
        )}

        <div className={styles.score}>
          <div className={`${styles.value} ${diff > 0 ? styles.winning : ""}`}>{showing[0]}</div>
          <div className={styles.divider} />
          <div className={`${styles.value} ${diff < 0 ? styles.winning : ""}`}>{showing[1]}</div>
        </div>

        <div className={styles.extra}>
          {!!firstHalf && (
            <div className={styles.item}>
              <div className={styles.icon}>
                <img src={iconHtSvg.src} alt="" />
              </div>
              <div className={styles.text}>
                {firstHalf[0]}-{firstHalf[1]}
              </div>
            </div>
          )}
          {!!corner && (
            <div className={styles.item}>
              <div className={styles.icon}>
                <img src={iconCornerSvg.src} alt="" />
              </div>
              <div className={styles.text}>
                {corner[0] ?? 0}-{corner[1] ?? 0}
              </div>
            </div>
          )}
          {!!sub && (
            <div className={styles.item}>
              <div className={styles.text}>
                {sub[0]}-{sub[1]}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const [date, time] = hydrated ? formatBeginTime(data.bt).split(" ") : ["", ""];
  return (
    <div className={`${styles.status} ${styles.statusPre}`}>
      <div className={styles.period}>
        <span>{language?.matchStatus[data.ms]}</span>
      </div>
      <div className={styles.startTime}>
        <div>{date}</div>
        <div>{time}</div>
      </div>
      <div className={styles.vs}>VS</div>
    </div>
  );
}

/** 赛前引导视频：视频文件直接播放，否则按 Cloudflare Stream 的视频 id 嵌入，对应 h5 components/AutoPlayVideo */
function GuideVideo({ source }: { source: string | null }) {
  if (!source) return null;
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)(\?.*)?$/.test(source.toLowerCase())) {
    return (
      <video
        autoPlay
        loop
        controls
        controlsList="nodownload noremoteplayback noplaybackrate"
        muted
        disablePictureInPicture
        playsInline
        style={{ width: "100%", height: "100%" }}
      >
        <source src={source} type="video/mp4" />
      </video>
    );
  }
  return (
    <iframe
      src={`https://iframe.cloudflarestream.com/${source}?muted=true&preload=metadata&loop=true&autoplay=true`}
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
      allowFullScreen
    />
  );
}

/** 观看人数：9000～11000 之间每分钟随机变化，显示为 10.2k，对应 h5 hooks/useRandomData */
function useFireCount() {
  const [value, setValue] = useState(10000);
  useEffect(() => {
    const random = () => setValue(Math.floor(Math.random() * 2001) + 9000);
    const first = setTimeout(random, 0);
    const timer = setInterval(random, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return value > 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

/** 比分区位置上的视频 / 动画播放器 */
function InlinePlayer({ url, type, onClose, onFloat }: IframeState & { onClose: () => void; onFloat: () => void }) {
  const { data, liveGuideVideo } = useDetail();
  const fireCount = useFireCount();

  if (type === "video" && data.ms === MatchStatus.NotStarted) {
    return (
      <div className={`${styles.iframeContainer} ${styles.iframeAutoPlayVideo}`}>
        <GuideVideo source={liveGuideVideo} />
        <div className={styles.toolbar}>
          <a className={styles.item} onClick={onClose}>
            <img src={buttonCloseSvg.src} alt="" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.iframeContainer}>
      <iframe allowFullScreen allow="autoplay" src={url} />
      <div className={styles.toolbar}>
        <a className={styles.item} onClick={onClose}>
          <img src={buttonCloseSvg.src} alt="" />
        </a>
        <a className={styles.item} onClick={onFloat}>
          <img src={iconFloatWindowSvg.src} alt="" />
        </a>
      </div>
      {type === "video" && (
        <div className={styles.viewerCount}>
          <img className={styles.fireSvg} src={fireSvg.src} alt="" />
          <span className={styles.count}>{fireCount}</span>
        </div>
      )}
    </div>
  );
}

/** 小窗播放：按住顶部“Kéo cửa sổ”拖动，限制在屏幕内，对应 h5 用 react-draggable 实现的 _IframeFloat */
function FloatPlayer({ url, onClose, onExit }: IframeState & { onClose: () => void; onExit: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ startX: number; startY: number; base: { x: number; y: number }; rect: DOMRect } | null>(null);

  const onPointerDown = (e: ReactPointerEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    drag.current = { startX: e.clientX, startY: e.clientY, base: offset, rect };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
    const dx = clamp(e.clientX - d.startX, -d.rect.left, window.innerWidth - d.rect.right);
    const dy = clamp(e.clientY - d.startY, -d.rect.top, window.innerHeight - d.rect.bottom);
    setOffset({ x: d.base.x + dx, y: d.base.y + dy });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div ref={boxRef} className={`${styles.iframeContainer} ${styles.floatWindow}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
      <div className={styles.handle} style={{ touchAction: "none" }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        Kéo cửa sổ
      </div>
      <iframe allowFullScreen allow="autoplay" src={url} />
      <a className={`${styles.item} ${styles.close}`} onClick={onClose}>
        <img src={buttonCloseSvg.src} alt="" />
      </a>
      <div className={styles.back}>
        <a className={styles.item} onClick={onExit}>
          <img src={floatExitSvg.src} alt="" />
        </a>
      </div>
    </div>
  );
}

/** 篮球每节、网球每盘等的比分，以及合计 */
function ScorePeriods() {
  const { data } = useDetail();
  const sid = data.lg.sid;

  const arr = useMemo(() => {
    if (sid == null || !SCORE_PERIODS[sid]) return [];
    return SCORE_PERIODS[sid]
      .map(
        (pe) =>
          (data.nsg ?? []).find(
            (el) => (el.tyg === ScoreType.SetScore || el.tyg === ScoreType.GameScore || el.tyg === ScoreType.Score) && el.pe === pe,
          )?.sc,
      )
      .filter((s): s is [number, number] => Array.isArray(s));
  }, [data.nsg, sid]);

  if (!arr.length) return null;
  const showTotal = sid == null || !NO_TOTAL_SPORTS.includes(sid);
  const total = arr.reduce((acc, x) => [acc[0] + x[0], acc[1] + x[1]], [0, 0]);

  return (
    <div className={styles.scorePeriods}>
      <div className={styles.sets}>
        {arr.map((el, i) => (
          <span key={i}>{el.join("-")}</span>
        ))}
      </div>
      {showTotal && (
        <div className={styles.sum}>
          <strong>Tổng</strong>
          <strong>
            {total[0]}-{total[1]}
          </strong>
          <span className={styles.total}>({total[0] + total[1]})</span>
        </div>
      )}
    </div>
  );
}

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

  // 已登录看比赛视频时上报观看时长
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

  const openVideo = () => {
    if (!isLogin) return router.push("/login");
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
