"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";
import { useDebounced } from "@/lib/h5/hooks";

type KeywordsInput = { keywords: string; setKeywords: (v: string) => void };

/** 输入框里的原始内容，每敲一个字都会变 */
const InputContext = createContext<KeywordsInput | null>(null);
/** 用来搜索的词：去掉首尾空格，输入停顿 300ms 后才更新 */
const SearchTermContext = createContext<string | null>(null);

/**
 * 列表页搜索词。放在列表的 layout 里，切换厂商（换路由参数）时不会被清空，与 h5 一致。
 * 输入框和列表分别订阅：打字时只有输入框重新渲染，游戏列表等防抖结束、搜索词真正变化后才更新
 */
export function ListKeywordsProvider({ children }: { children: ReactNode }) {
  const [keywords, setKeywords] = useState("");
  const searchTerm = useDebounced(keywords.trim(), 300);
  const input = useMemo(() => ({ keywords, setKeywords }), [keywords]);

  return (
    <InputContext value={input}>
      <SearchTermContext value={searchTerm}>{children}</SearchTermContext>
    </InputContext>
  );
}

/** 搜索框用：原始输入和修改方法 */
export function useKeywordsInput(): KeywordsInput {
  const ctx = use(InputContext);
  if (!ctx) throw new Error("useKeywordsInput 必须在 ListKeywordsProvider 内使用");
  return ctx;
}

/** 列表用：防抖后的搜索词 */
export function useSearchTerm(): string {
  const term = use(SearchTermContext);
  if (term === null) throw new Error("useSearchTerm 必须在 ListKeywordsProvider 内使用");
  return term;
}
