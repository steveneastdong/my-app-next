"use client";

import { createContext, useContext } from "react";
import type { BetLanguage } from "@/domain/sports/bet-language";

/** FB 语言表（玩法时段名 period、比赛阶段名 matchPeriod），由页面从服务端取好传下来，对应 h5 fbLanguageFile */
export const NotesLanguage = createContext<BetLanguage | null>(null);

/** 玩法时段名，对应 h5 hooks/useMgPeriodName；没有语言表时为空 */
export function usePeriodName() {
  const language = useContext(NotesLanguage);
  return (pe?: number) => (pe != null && language?.period[pe]) || "";
}

export const useMatchPeriodNames = () => useContext(NotesLanguage)?.matchPeriod;
