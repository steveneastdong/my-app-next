"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide, type SwiperRef } from "swiper/react";
import "swiper/css";
import blueArrowSvg from "@/assets/h5/mine/svg/blue-arrow.svg";
import { fileUrl } from "@/lib/files";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { checkRecord, getLoginPrompt, type LoginPrompt } from "./api";
import styles from "./styles/announcement.module.scss";

/** 公告里的轮播图：5 秒自动切换，下方是可点击的指示条 */
function Pictures({ items }: { items: string[] }) {
  const ref = useRef<SwiperRef>(null);
  const [current, setCurrent] = useState(0);
  return (
    <div className={styles.swiper}>
      <Swiper
        ref={ref}
        modules={[Autoplay]}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        loop={items.length > 1}
        className={styles.swiperInner}
        onSlideChange={(s) => setCurrent(s.realIndex)}
      >
        {items.map((el) => (
          <SwiperSlide key={el}>
            <div className={styles.picture} style={{ backgroundImage: `url(${fileUrl(el)})` }} />
          </SwiperSlide>
        ))}
      </Swiper>
      <div className={styles.customIndicator}>
        {items.map((el, i) => (
          <a key={el} className={current === i ? styles.current : ""} onClick={() => ref.current?.swiper.slideToLoop(i)} />
        ))}
      </div>
    </div>
  );
}

/** 公告正文是后台编辑的富文本，过滤掉脚本等可执行内容后再显示 */
function RichText({ html }: { html: string }) {
  const safe = useMemo(() => sanitizeHtml(html), [html]);
  return <div className={styles.textContent} dangerouslySetInnerHTML={{ __html: safe }} />;
}

const pictures = (item: LoginPrompt) => (item.carouselPicture ? item.carouselPicture.split(",") : null);

function Item({ item, expanded, onExpand }: { item: LoginPrompt; expanded: boolean; onExpand: (id: string) => void }) {
  const arr = pictures(item);
  return (
    <div className={`${styles.item} ${expanded ? styles.expanded : ""}`}>
      <div className={styles.caption} onClick={() => onExpand(item.id)}>
        <div className={styles.title}>{item.promptTitle}</div>
        <div className={styles.arrow}>
          <img src={blueArrowSvg.src} alt="" />
        </div>
      </div>
      <div className={styles.content}>
        {!!arr && <Pictures items={arr} />}
        <RichText html={item.promptContent} />
      </div>
    </div>
  );
}

/** 公告列表：置顶公告（mainStatus 为 1）单独展示在上方，其余折叠，默认展开第一条 */
function Announcement({ items }: { items: LoginPrompt[] }) {
  const list = [...items].sort((a, b) => a.sort - b.sort).sort((a, b) => a.mainStatus - b.mainStatus);
  const preferred = list[0]?.mainStatus === 1 ? list[0] : undefined;
  const rest = preferred ? list.slice(1) : list;
  const [expanded, setExpanded] = useState<string | undefined>(preferred ? undefined : rest[0]?.id);
  const prefPics = preferred && pictures(preferred);

  return (
    <div className={styles.wrapper}>
      <div>
        {preferred && (
          <div className={styles.preferred}>
            <div className={styles.title}>{preferred.promptTitle}</div>
            {!!prefPics && <Pictures items={prefPics} />}
            <RichText html={preferred.promptContent} />
          </div>
        )}
        <div className={styles.list}>
          {rest.map((el) => (
            <Item key={el.id} item={el} expanded={el.id === expanded} onExpand={setExpanded} />
          ))}
        </div>
      </div>
    </div>
  );
}

let current: LoginPrompt[] | null = null;
const listeners = new Set<() => void>();
const setCurrent = (next: LoginPrompt[] | null) => {
  current = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** 登录成功后拉取公告，有内容就弹出，对应 h5 mine/components/Announcement 的 showAnnouncement */
export async function showAnnouncement() {
  try {
    const res = await getLoginPrompt();
    if (res.data?.length) setCurrent(res.data);
  } catch {}
}

/** 挂在布局里，跨页面保持（登录后会跳转到体育页） */
export function AnnouncementHost() {
  const items = useSyncExternalStore(subscribe, () => current, () => null);
  if (!items) return null;

  // 关闭时上报已读（h5 在这之后可能弹新人奖励，该弹窗暂未迁移）
  const close = () => {
    setCurrent(null);
    void checkRecord().catch(() => {});
  };

  return (
    <div className={styles.mask} onClick={close}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.body}>
          <Announcement items={items} />
        </div>
        <a className={styles.close} onClick={close} aria-label="close" />
      </div>
    </div>
  );
}
