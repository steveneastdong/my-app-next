"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import betLimitImg from "@/assets/h5/sports/img/betLimit-alert.jpg";
import { PlayType, showByMatchStatus } from "./constants";
import type { ScoreGroup } from "./types";
import { getUserName } from "@/lib/session";
import { useBetStore } from "./bet-store";
import "./add-bet.scss";

/** 投注单最多 10 项 */
const MAX_BETS = 10;

/** 列表 / 热门 / 详情里的赛事、玩法、盘口、选项，字段都是接口原样 */
export type AddBetParams = {
  match: {
    id: number;
    nm?: string;
    sid: number;
    ts: { na: string; lurl?: string }[];
    lg: { na: string };
    nsg?: ScoreGroup[];
    bt: number;
    mc?: { pe?: number; r?: boolean; s?: number };
    ms?: number;
  };
  mg: { mty?: number; pe?: number; nm?: string; tps?: string[] };
  mk: { id?: number; ss?: number; au?: number };
  op: { na?: string; nm?: string; od?: number; bod?: number; odt?: number; ty?: number };
  /** 赛事分组（URL / 列表的 type） */
  type: number;
};

/** 按比赛状态和开赛日期判断分组：进行中为滚球，否则今天开赛为今日、之后为早盘（h5 transformMatchType） */
export function matchType(match: { ms?: number; bt: number }) {
  if (showByMatchStatus(match.ms).play) return PlayType.Live;
  return new Date(match.bt).toDateString() === new Date().toDateString() ? PlayType.Today : PlayType.Early;
}

/** 超过 10 项时的提示，对应 h5 RenderOp / OddsContainer 里的 toast */
function limitToast() {
  toast(
    <div className="fix-bet-limit-toast-content">
      <img src={betLimitImg.src} alt="" />
      <span>Chỉ có thể chọn tối đa 10 trận</span>
    </div>,
    { className: "fix-bet-limit-toast", duration: 4000, icon: null },
  );
}

/**
 * 点赔率加入投注单，对应 h5 hooks/useAddBet 和各处的 handleAddBet：
 * 未登录跳登录页；满 10 项提示；“关注”分类按比赛状态换成滚球 / 今日 / 早盘
 */
export function useAddBet() {
  const router = useRouter();
  return ({ match, mg, mk, op, type }: AddBetParams) => {
    if (getUserName() === null) {
      router.push("/login");
      return;
    }
    const { betList, toggleItem } = useBetStore.getState();
    if (betList.length >= MAX_BETS) {
      limitToast();
      return;
    }
    if (mk.id == null || op.od == null || op.bod == null || op.ty == null) return;
    toggleItem({
      teamInfo: { id: match.id, nm: match.nm, sid: match.sid, ts: match.ts, lg: { na: match.lg.na }, nsg: match.nsg, bt: match.bt, mc: match.mc, ms: match.ms },
      type: type === PlayType.Favorite ? matchType(match) : type,
      au: mk.au,
      ss: mk.ss ?? 0,
      marketId: mk.id,
      na: op.na ?? "",
      nm: op.nm ?? "",
      od: op.od,
      bod: op.bod,
      odt: op.odt,
      ty: op.ty,
      mty: mg.mty ?? 0,
      pe: mg.pe,
      mgNm: mg.nm,
      tps: mg.tps,
      addedAt: Date.now(),
    });
  };
}

/** 这个选项是否已在投注单里（选中高亮） */
export const useIsSelected = (matchId: number, marketId: number | undefined, ty: number | undefined) =>
  useBetStore((s) => marketId != null && s.betList.some((el) => el.matchId === matchId && el.marketId === marketId && el.ty === ty));
