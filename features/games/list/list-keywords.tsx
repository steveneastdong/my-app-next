"use client";

import { createContext, use, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

type KeywordsInput = { keywords: string; setKeywords: (v: string) => void };

/** 输入框里的原始内容，每敲一个字都会变 */
const InputContext = createContext<KeywordsInput | null>(null);
/** 用来搜索的词：去掉首尾空格，输入停顿 300ms 后才更新 */
const SearchTermContext = createContext<string | null>(null);

/**
 * 列表页搜索词。放在列表的 layout 里，切换厂商（换路由参数）时不会被清空，与 h5 一致。
 * 输入框和列表分别订阅：打字时只有输入框重新渲染，游戏列表等防抖结束、搜索词真正变化后才更新。
 *
 * 回到大厅时 Next 只是把列表页藏起来（Activity），state 还在；h5 回大厅会卸载列表、清空搜索词。
 * 所以在页面被隐藏时把输入和搜索词一起清空（只清输入的话，再显示时列表会先用旧词查一次）
 */
export function ListKeywordsProvider({ children }: { children: ReactNode }) {
  const [keywords, setKeywords] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearchTerm(keywords.trim()), 300);
    return () => clearTimeout(t);
  }, [keywords]);
  useLayoutEffect(
    () => () => {
      setKeywords("");
      setSearchTerm("");
    },
    [],
  );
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
