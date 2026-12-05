"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { OrderStatus, type BetAmountValue, type BetItem, type JumpLineResult, type OrderStatusValue, type SosItem } from "./bet-types";

/** 加入投注单时传入的选项 */
export type NewBetItem = Omit<BetItem, "betKey" | "matchId" | "smin" | "smax">;

interface BetState {
  /** 单关批量金额 */
  batchInput: string;
  /** 投注单为空后第一次加入时自动打开弹窗 */
  isInitialClick: boolean;
  /** 当前展开键盘的输入框 */
  showKeyboardBetKey: string;
  orderStatus: OrderStatusValue;
  /** 当前是串关 */
  isSelectSeries: boolean;
  visible: boolean;
  betList: BetItem[];
  /** 合并了实时赔率的投注单，以及 3 秒前的那一份（用来提示赔率变化） */
  realTimeList: BetItem[];
  prevRealTimeList: BetItem[];
  /** 已下单的单关选项 / 金额、串关组合 */
  orderRealTimeList: BetItem[];
  orderBetAmountValueList: BetAmountValue[];
  orderSosList: SosItem[];
  /** 串关组合（赔率、限额、填写的金额） */
  sosList: SosItem[];
  betAmountValueList: BetAmountValue[];
}

interface BetActions {
  setVisible: (visible: boolean) => void;
  setIsSelectSeries: (value: boolean) => void;
  setShowKeyboardBetKey: (key: string) => void;
  setOrderStatus: (value: OrderStatusValue) => void;
  /** 加入投注单；同一盘口再点同一选项则移除，点另一选项则替换 */
  toggleItem: (item: NewBetItem) => void;
  deleteBetItem: (betKey: string) => void;
  deleteAll: () => void;
  updateItemBetAmount: (item: BetAmountValue) => void;
  updateSosList: (sos: NonNullable<JumpLineResult["sos"]>) => void;
  setRealTimeList: (list: BetItem[]) => void;
  clearPrevRealTimeList: () => void;
  /** 记下这次提交的单关 / 串关，进入确认中 */
  startSingleOrder: (amounts: BetAmountValue[], items: BetItem[]) => void;
  startMultipleOrder: (sos: SosItem[]) => void;
}

const INITIAL: BetState = {
  batchInput: "",
  isInitialClick: true,
  showKeyboardBetKey: "",
  orderStatus: OrderStatus.Initial,
  isSelectSeries: false,
  visible: false,
  betList: [],
  realTimeList: [],
  prevRealTimeList: [],
  orderRealTimeList: [],
  orderBetAmountValueList: [],
  orderSosList: [],
  sosList: [],
  betAmountValueList: [],
};

/**
 * 投注单，对应 h5 stores/betting/useStore：
 * 存在 localStorage（bettingStore，格式与 h5 一致），刷新页面后投注单还在。
 * 服务端渲染时没有投注单，进入浏览器后由 BetHost 调用 rehydrate 读出来，避免水合不一致。
 */
export const useBetStore = create<BetState & BetActions>()(
  persist(
    (set, get) => ({
      ...INITIAL,

      // 下单后关闭弹窗即清空投注单（h5 toogleVisible）
      setVisible: (visible) => {
        const finished = get().orderStatus !== OrderStatus.Initial;
        set({ visible, batchInput: "" });
        if (finished) setTimeout(() => get().deleteAll());
      },
      setIsSelectSeries: (isSelectSeries) => set({ isSelectSeries }),
      setShowKeyboardBetKey: (showKeyboardBetKey) => set({ showKeyboardBetKey }),
      // 已出结果（成功 / 失败）后不再被覆盖
      setOrderStatus: (orderStatus) => {
        const current = get().orderStatus;
        if (current !== OrderStatus.Success && current !== OrderStatus.Fail) set({ orderStatus });
      },

      toggleItem: (item) => {
        const { betList, betAmountValueList, isInitialClick } = get();
        const betKey = `${item.teamInfo.id}-${item.marketId}`;
        const next: BetItem = { ...item, betKey, matchId: item.teamInfo.id, smin: 0, smax: 0 };
        const amount: BetAmountValue = { betKey, amountValue: "" };

        const idx = betList.findIndex((el) => el.matchId === next.matchId && el.marketId === next.marketId);
        let nextList: BetItem[];
        let nextAmounts: BetAmountValue[];
        if (idx > -1 && betList[idx].ty === next.ty) {
          nextList = betList.filter((_, i) => i !== idx);
          nextAmounts = betAmountValueList.filter((_, i) => i !== idx);
        } else if (idx > -1) {
          nextList = betList.map((el, i) => (i === idx ? next : el));
          nextAmounts = betAmountValueList.map((el, i) => (i === idx ? amount : el));
        } else {
          nextList = [...betList, next];
          nextAmounts = [...betAmountValueList, amount];
        }
        // 从串关分类加入的，自动切到串关
        const series = next.type === 2 && !(idx > -1 && betList[idx].ty === next.ty) ? { isSelectSeries: true } : {};

        set({ betList: nextList, betAmountValueList: nextAmounts, ...series });
        if (isInitialClick) {
          set({ isInitialClick: false });
          setTimeout(() => get().setVisible(true));
        } else if (nextList.length === 0) {
          set({ isInitialClick: true });
        }
      },

      deleteBetItem: (betKey) => {
        const betList = get().betList.filter((el) => el.betKey !== betKey);
        const betAmountValueList = get().betAmountValueList.filter((el) => el.betKey !== betKey);
        set({ betList, betAmountValueList });
        if (betList.length === 0) {
          get().setVisible(false);
          set({ isInitialClick: true });
        }
        if (betList.length === 1) set({ isSelectSeries: false });
      },

      deleteAll: () => {
        if (get().visible) get().setVisible(false);
        set({
          betList: [],
          betAmountValueList: [],
          sosList: [],
          orderBetAmountValueList: [],
          orderStatus: OrderStatus.Initial,
          isSelectSeries: false,
          isInitialClick: true,
        });
      },

      updateItemBetAmount: ({ betKey, amountValue }) => {
        const { isSelectSeries, sosList, betAmountValueList } = get();
        if (isSelectSeries) {
          set({ sosList: sosList.map((el) => (String(el.sn) === betKey ? { ...el, betAmount: amountValue } : el)) });
        } else if (betKey === "batchInput") {
          set({ betAmountValueList: betAmountValueList.map((el) => ({ ...el, amountValue })), batchInput: amountValue });
        } else {
          set({ betAmountValueList: betAmountValueList.map((el) => (el.betKey === betKey ? { betKey, amountValue } : el)) });
        }
      },

      // 刷新组合时保留已填写的金额
      updateSosList: (sos) => {
        const prev = get().sosList;
        set({
          sosList: sos.map((el) => ({
            in: el.in,
            mi: el.mi,
            mx: el.mx,
            sn: el.sn,
            sodd: el.sodd,
            betAmount: prev.find((p) => p.sn === el.sn)?.betAmount ?? "",
          })),
        });
      },

      setRealTimeList: (realTimeList) => set((s) => ({ realTimeList, prevRealTimeList: s.realTimeList })),
      clearPrevRealTimeList: () => set({ prevRealTimeList: [] }),

      startSingleOrder: (orderBetAmountValueList, orderRealTimeList) => {
        get().setOrderStatus(OrderStatus.Confirm);
        set({ orderBetAmountValueList, orderRealTimeList });
      },
      startMultipleOrder: (orderSosList) => {
        get().setOrderStatus(OrderStatus.Confirm);
        set({ orderSosList });
      },
    }),
    {
      name: "bettingStore",
      skipHydration: true,
      // 与 h5 一致只存数据字段
      partialize: (s): BetState => ({
        batchInput: s.batchInput,
        isInitialClick: s.isInitialClick,
        showKeyboardBetKey: s.showKeyboardBetKey,
        orderStatus: s.orderStatus,
        isSelectSeries: s.isSelectSeries,
        visible: s.visible,
        betList: s.betList,
        realTimeList: s.realTimeList,
        prevRealTimeList: s.prevRealTimeList,
        orderRealTimeList: s.orderRealTimeList,
        orderBetAmountValueList: s.orderBetAmountValueList,
        orderSosList: s.orderSosList,
        sosList: s.sosList,
        betAmountValueList: s.betAmountValueList,
      }),
    },
  ),
);
