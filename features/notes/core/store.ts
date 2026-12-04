"use client";

import { create } from "zustand";

type NotesState = {
  /** 未结算注单数（切换标签上的红点），对应 h5 stores/notes 的 orderUnSettleNumber */
  count: number;
  /** 提前结算处理中的注单（三方单号），离开页面再回来仍显示“ĐANG XỬ LÝ”，对应 h5 orderNoSet */
  pending: string[];
  /** 加一表示需要立即刷新未结算列表 */
  refreshSeq: number;
  /** 加一表示收起所有注单的预约 / 部分结算面板，对应 h5 showPanel */
  panelSeq: number;
  setCount: (n: number) => void;
  addPending: (no: string) => void;
  removePending: (no: string) => void;
  refresh: () => void;
  closePanels: () => void;
};

export const useNotesStore = create<NotesState>()((set) => ({
  count: 0,
  pending: [],
  refreshSeq: 0,
  panelSeq: 0,
  setCount: (count) => set({ count }),
  addPending: (no) => set((s) => ({ pending: s.pending.includes(no) ? s.pending : [...s.pending, no] })),
  removePending: (no) => set((s) => ({ pending: s.pending.filter((el) => el !== no) })),
  refresh: () => set((s) => ({ refreshSeq: s.refreshSeq + 1 })),
  closePanels: () => set((s) => ({ panelSeq: s.panelSeq + 1 })),
}));

export const useUnsettledCount = () => useNotesStore((s) => s.count);
