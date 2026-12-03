"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Keywords = { keywords: string; setKeywords: (v: string) => void };

const KeywordsContext = createContext<Keywords | null>(null);

/** 列表页搜索词。放在列表的 layout 里，切换厂商（换路由参数）时不会被清空，与 h5 一致 */
export function ListKeywordsProvider({ children }: { children: ReactNode }) {
  const [keywords, setKeywords] = useState("");
  const value = useMemo(() => ({ keywords, setKeywords }), [keywords]);
  return <KeywordsContext.Provider value={value}>{children}</KeywordsContext.Provider>;
}

export function useListKeywords(): Keywords {
  const ctx = useContext(KeywordsContext);
  if (!ctx) throw new Error("useListKeywords 必须在 ListKeywordsProvider 内使用");
  return ctx;
}
