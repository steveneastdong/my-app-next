"use client";

import { useRouter } from "next/navigation";
import { useRef, type MouseEvent } from "react";
import emptyPageSvg from "@/assets/h5/common/svg/empty-page.svg";
import downIcon from "@/assets/h5/sports/img/SportsList/down.png";
import upIcon from "@/assets/h5/sports/img/SportsList/up.png";
import iconLockSvg from "@/assets/h5/sports/svg/icon-lock.svg";
import iconUpSvg from "@/assets/h5/sports/svg/icon-up.svg";
import lockSvg from "@/assets/h5/sports/svg/lock.svg";
import upArrowSvg from "@/assets/h5/sports/svg/up_arrow.svg";
import upArrowActiveSvg from "@/assets/h5/sports/svg/up_arrow_active.svg";
import { useAddBet, useIsSelected } from "@/features/betting/add-bet";
import { COMPANY_LOGO } from "@/features/sports/core/constants";
import { useHydrated } from "@/lib/h5/hooks";
import { formatBeginTime } from "@/features/sports/core/utils";
import { useSession } from "@/lib/h5/session";
import {
  getMarketTags,
  isCorrectScore,
  MARKET_ACTIVE,
  MARKET_CLOSED,
  MARKET_TAG,
  OUTRIGHT_MATCH,
  OUTRIGHT_PLAY_TYPE,
  PARTIES_WITH_EVEN,
  PARTIES_WITHOUT_EVEN,
} from "./constants";
import { useDetail, usePreferredMarkets, type MenuKey } from "./context";
import type { DetailMarket, DetailMarketGroup, DetailOption } from "./types";
import detailStyles from "./styles/detail.module.scss";
import menuStyles from "./styles/menus.module.scss";
import oddsStyles from "./styles/odds-section.module.scss";
import outrightStyles from "./styles/outright-caption.module.scss";
import tagStyles from "./styles/tags.module.scss";

const MENUS: { text: string; key: MenuKey }[] = [
  { text: "ĐẶT CƯỢC", key: "bet" },
  { text: "PHÒNG CHAT", key: "chat" },
];

/** 投注 / 聊天室切换，对应 h5 SportDetail/components/Menus（聊天室需要登录） */
export function Menus() {
  const router = useRouter();
  const { isLogin } = useSession();
  const { currentMenu, setCurrentMenu } = useDetail();
  return (
    <div className={menuStyles.menus}>
      {MENUS.map((el) => (
        <a
          key={el.key}
          className={`${menuStyles.menuItem} ${el.key === currentMenu ? menuStyles.current : ""}`}
          onClick={() => {
            if (!isLogin && el.key === "chat") return router.push("/login");
            setCurrentMenu(el.key);
          }}
        >
          {el.text}
        </a>
      ))}
    </div>
  );
}

/** 一键收起 / 展开全部玩法 */
function useHiddenAll() {
  const { data, hidden, setHidden } = useDetail();
  const isHiddenAll = hidden.length === data.mg.length;
  return { isHiddenAll, toggle: () => setHidden(isHiddenAll ? [] : data.mg.map((el) => el.nm)) };
}

/** 玩法标签栏，对应 h5 SportDetail/components/Tags */
export function Tags() {
  const { data, currentTag, setCurrentTag } = useDetail();
  const { isHiddenAll, toggle } = useHiddenAll();
  const tags = getMarketTags(data.mg);

  return (
    <div className={tagStyles.categories}>
      <div className={`${tagStyles.arrow} ${isHiddenAll ? tagStyles.arrowDown : ""}`} onClick={toggle}>
        <img src={iconUpSvg.src} alt="" />
      </div>
      <div className={tagStyles.divider} />
      <div className={tagStyles.scroll}>
        <a className={currentTag === "all" ? tagStyles.current : ""} onClick={() => setCurrentTag("all")}>
          Tất cả
        </a>
        {tags.map((el) => (
          <a key={el} className={currentTag === el ? tagStyles.current : ""} onClick={() => setCurrentTag(el)}>
            {el === "q" ? "1/4 trận" : MARKET_TAG[el]}
          </a>
        ))}
      </div>
    </div>
  );
}

/** 冠军盘的标题栏：结束时间 + 一键收起，对应 h5 SportDetail/components/OutrightCaption */
export function OutrightCaption() {
  const { data } = useDetail();
  const hydrated = useHydrated();
  const { isHiddenAll, toggle } = useHiddenAll();
  // DD-MM-YYYY HH:mm（浏览器本地时区）
  const [dm, hm] = formatBeginTime(data.bt).split(" ");
  const endTime = hydrated ? `${dm}-${new Date(data.bt).getFullYear()} ${hm}` : "";

  return (
    <div className={outrightStyles.outrightCaption}>
      <div className={outrightStyles.caption}>Cược Đội Vô Địch</div>
      <div className={outrightStyles.endTime}>Ngày Kết Thúc {endTime}</div>
      <div className={`${outrightStyles.arrow} ${isHiddenAll ? outrightStyles.arrowDown : ""}`} onClick={toggle}>
        <img src={iconUpSvg.src} alt="" />
      </div>
    </div>
  );
}

/** 盘口上方的两队名（部分玩法中间加“Hòa”），对应 h5 OddsSection/Parties */
function Parties({ item }: { item: DetailMarketGroup }) {
  const { data } = useDetail();
  const hasEven = PARTIES_WITH_EVEN.includes(item.mty);
  if (!hasEven && !PARTIES_WITHOUT_EVEN.includes(item.mty)) return null;

  const team = (i: 0 | 1) => (
    <div className={oddsStyles.team}>
      <div className={oddsStyles.logo} style={{ backgroundImage: `url(${data.ts[i]?.lurl || COMPANY_LOGO})` }} />
      <div className={oddsStyles.name}>{data.ts[i]?.na}</div>
    </div>
  );

  return (
    <div className={oddsStyles.parties}>
      {team(0)}
      {hasEven && <div className={oddsStyles.even}>Hòa</div>}
      {team(1)}
    </div>
  );
}

/** 单个赔率：锁盘显示锁，否则显示赔率和涨跌箭头；点击加入投注单，已加入的高亮 */
function OddsItem({ item, mk, mg, id }: { item: DetailOption; mk: DetailMarket; mg: DetailMarketGroup; id: string }) {
  const router = useRouter();
  const { isLogin } = useSession();
  const { data, cachedOdds, type } = useDetail();
  const addBet = useAddBet();
  const isCurrent = useIsSelected(data.id, mk.id, item.ty);
  // 接口偶尔会给出没有赔率的选项（h5 遇到会直接报错），按锁盘处理
  const od = typeof item.od === "number" && typeof item.bod === "number" ? item.od : null;
  const isLocked = mk.ss !== MARKET_ACTIVE || od === null || od < 0;
  const cached = cachedOdds[id];
  const diff = isLocked || od === null || typeof cached !== "number" ? 0 : od - cached;

  const onClick = () => {
    if (!isLogin) return router.push("/login");
    if (isLocked) return;
    addBet({ match: data, mg, mk, op: item, type });
  };

  return (
    <div className={`${oddsStyles.oddsItem} ${isCurrent ? oddsStyles.current : ""}`} onClick={onClick}>
      <div className={`${oddsStyles.label} ${type === OUTRIGHT_PLAY_TYPE ? oddsStyles.labelChampion : ""}`}>{item.nm}</div>
      {isLocked ? (
        <div className={oddsStyles.iconLock}>
          <img src={iconLockSvg.src} alt="" />
        </div>
      ) : (
        <div className={`${oddsStyles.value} ${diff > 0 ? oddsStyles.oddsUp : diff < 0 ? oddsStyles.oddsDown : ""}`}>
          <span>{item.bod?.toFixed(2)}</span>
          {diff !== 0 && <img className={oddsStyles.oddsChange} src={(diff > 0 ? upIcon : downIcon).src} alt="" />}
        </div>
      )}
    </div>
  );
}

/** 一个盘口的所有选项：波胆按主胜 / 平 / 客胜分三列；选项多或名字长时每行一个；否则一行排开 */
function OddsGroup({ mk, mg, correctScore }: { mk: DetailMarket; mg: DetailMarketGroup; correctScore: boolean }) {
  const odds = mk.op ?? [];
  const key = (el: DetailOption) => `${mk.id}/${el.na}`;
  const cell = (el: DetailOption) => <OddsItem key={key(el)} id={key(el)} item={el} mk={mk} mg={mg} />;

  if (correctScore) {
    const groups: DetailOption[][] = [[], [], []];
    for (const el of odds) {
      const scores = el.na.split("-").map(Number);
      if (scores.length !== 2 || scores.some((n) => Number.isNaN(n))) groups[1].push(el);
      else if (scores[0] > scores[1]) groups[0].push(el);
      else if (scores[0] === scores[1]) groups[1].push(el);
      else groups[2].push(el);
    }
    return (
      <div className={oddsStyles.oddsRow}>
        {groups.map((group, i) => (
          <div key={i}>
            {group.map((el) => (
              <div className={oddsStyles.oddsRow} key={key(el)}>
                {cell(el)}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  const labelLength = odds[0]?.nm?.length ?? 0;
  const isLabelLong = odds.length === 3 ? labelLength > 8 : labelLength > 16;
  if (isLabelLong || odds.length > 3) {
    return (
      <div>
        {odds.map((el) => (
          <div className={oddsStyles.oddsRow} key={key(el)}>
            {cell(el)}
          </div>
        ))}
      </div>
    );
  }
  return <div className={oddsStyles.oddsRow}>{odds.map(cell)}</div>;
}

/** 一个玩法：标题栏（点击收起，点右侧箭头置顶）+ 两队名 + 盘口，对应 h5 SportDetail/components/OddsSection */
function OddsSection({ item }: { item: DetailMarketGroup }) {
  const { data, type, hidden, setHidden } = useDetail();
  const { items: preferred, toggle } = usePreferredMarkets();
  const sortRef = useRef<HTMLDivElement>(null);
  const isHidden = hidden.includes(item.nm);
  const [title, period] = item.nm.split("-Hiệp");

  const onHeaderClick = (e: MouseEvent) => {
    if (sortRef.current?.contains(e.target as Node)) return toggle(item.nm);
    setHidden((v) => (isHidden ? v.filter((el) => el !== item.nm) : [...v, item.nm]));
  };

  const mks = item.mks.filter((el) => el.ss !== MARKET_CLOSED);
  const correctScore = isCorrectScore(item.mty);

  return (
    <div className={oddsStyles.oddsSection}>
      <div className={oddsStyles.header} onClick={onHeaderClick}>
        <div className={oddsStyles.dot} />
        {!!period && <div className={oddsStyles.label}>Hiệp {period}</div>}
        <div className={`${oddsStyles.title} ${type === OUTRIGHT_PLAY_TYPE ? oddsStyles.titleChampion : ""}`}>{title}</div>
        {data.ty !== OUTRIGHT_MATCH && (
          <div ref={sortRef} className={oddsStyles.arrow}>
            <img src={(preferred.includes(item.nm) ? upArrowActiveSvg : upArrowSvg).src} alt="" />
          </div>
        )}
      </div>
      {!isHidden && (
        <>
          <Parties item={item} />
          <div className={oddsStyles.oddsList}>
            {mks.map((el) => (
              <OddsGroup key={el.id} mk={el} mg={item} correctScore={correctScore} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** 所有玩法：按标签筛选，接口顺序为主，置顶的玩法排在前面（后置顶的更靠前） */
export function Sections() {
  const { data, currentTag } = useDetail();
  const { items: preferred } = usePreferredMarkets();

  if (!data.mg.length) {
    return (
      <div className={detailStyles.locked}>
        <img src={lockSvg.src} alt="" />
        <div className={detailStyles.desc}>Kèo đặt cược đã đóng</div>
      </div>
    );
  }

  const items = (currentTag === "all" ? [...data.mg] : data.mg.filter((el) => el.tps?.includes(currentTag)))
    .sort((a, b) => a.index - b.index)
    .sort((a, b) => preferred.indexOf(b.nm) - preferred.indexOf(a.nm));

  return (
    <div className={detailStyles.sections}>
      {items.map((el, i) => (
        <OddsSection key={i} item={el} />
      ))}
    </div>
  );
}

/** 聊天室未迁移：已登录切到聊天室时显示空状态 */
export function EmptyContent() {
  return (
    <div className={detailStyles.empty}>
      <img src={emptyPageSvg.src} alt="" />
      <p>Không có dữ liệu</p>
    </div>
  );
}
