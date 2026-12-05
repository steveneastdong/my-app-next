import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** 设计变量的约定，见 agents/rules/quality-design-tokens.md 和 quality-z-index.md */
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const THEME_FILE = "app/globals.css";
const SCANNED_DIRS = ["app", "features", "ui", "domain", "lib", "styles"];
/** 整页出错时样式表可能没加载，这一页只能写死颜色 */
const LITERALS_ALLOWED = new Set([THEME_FILE, "app/global-error.tsx"]);

const read = (file: string) => readFileSync(`${ROOT}${file}`, "utf8");
const sources = SCANNED_DIRS.flatMap((dir) =>
  readdirSync(`${ROOT}${dir}`, { recursive: true, encoding: "utf8" })
    .map((f) => `${dir}/${f.replaceAll("\\", "/")}`)
    .filter((f) => /\.(scss|css|tsx?)$/.test(f) && !f.endsWith(".test.ts")),
);

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)/g;

/** 各种写法的颜色统一成 8 位十六进制（#rrggbbaa），解析不了的返回 null */
function toHex8(color: string): string | null {
  if (color.startsWith("#")) {
    let hex = color.slice(1).toLowerCase();
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
    if (hex.length === 6) return `#${hex}ff`;
    return hex.length === 8 ? `#${hex}` : null;
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/.exec(color);
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  const byte = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${byte(+m[1])}${byte(+m[2])}${byte(+m[3])}${byte(alpha * 255)}`;
}

const colorTokens = [...read(THEME_FILE).matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)].map((m) => ({ name: m[1], value: m[2], hex: toHex8(m[2])! }));
const tokenByHex = new Map(colorTokens.map((t) => [t.hex, t.name]));

/** 样式表里的注释不算（注释掉的旧样式不用改） */
const withoutComments = (file: string, text: string) => (/\.s?css$/.test(file) ? text.replace(/\/\*[\s\S]*?\*\/|(?<![:\w])\/\/[^\n]*/g, "") : text);

describe("设计变量", () => {
  it("同一个颜色只有一个变量名", () => {
    expect(colorTokens.length).toBeGreaterThan(0);
    expect(tokenByHex.size).toBe(colorTokens.length);
  });

  it("规范文档的表格和主题里的定义一致", () => {
    const doc = read("agents/rules/quality-design-tokens.md").split("\n");
    const rows = colorTokens.map((t) => `| \`--color-${t.name}\` | \`${t.value}\` |`);
    for (const m of read(THEME_FILE).matchAll(/--((?:gradient|shadow)-[\w-]+):/g)) rows.push(`| \`--${m[1]}\` |`);
    expect(rows.filter((row) => !doc.some((line) => line.startsWith(row)))).toEqual([]);
  });

  it("等于设计变量的颜色不写字面量", () => {
    const found = sources
      .filter((file) => !LITERALS_ALLOWED.has(file))
      .flatMap((file) =>
        [...withoutComments(file, read(file)).matchAll(COLOR)]
          .map((m) => ({ literal: m[0], token: tokenByHex.get(toHex8(m[0]) ?? "") }))
          .filter((c) => c.token)
          .map((c) => `${file}: ${c.literal} 应写成 var(--color-${c.token})`),
      );
    expect(found).toEqual([]);
  });

  it("主题里已有的渐变和投影不照着数值再写一遍", () => {
    // 颜色写法、大小写、空格不同也算同一个值
    const canon = (value: string) =>
      value
        .replace(COLOR, (c) => toHex8(c) ?? c)
        .replaceAll("var(--h5-px)", "var(--spacing)")
        .replace(/calc\(([\d.]+) \* var\(--spacing\)\)/g, "calc(var(--spacing) * $1)")
        .toLowerCase()
        .replace(/\s+/g, "");
    const tokens = [...read(THEME_FILE).matchAll(/--((?:gradient|shadow)-[\w-]+):\s*([^;]+);/g)].map((m) => ({ name: m[1], value: canon(m[2]) }));
    expect(tokens.length).toBeGreaterThan(0);
    const found = sources
      .filter((file) => !LITERALS_ALLOWED.has(file))
      .flatMap((file) => {
        const text = canon(withoutComments(file, read(file)));
        return tokens.filter((t) => text.includes(t.value)).map((t) => `${file}: 应写成 var(--${t.name})`);
      });
    expect(found).toEqual([]);
  });

  it("设计稿 px 的换算系数只在主题里定义一次", () => {
    const defines = sources.filter((file) => /--(?:spacing|h5-px)\s*:/.test(read(file)));
    expect(defines).toEqual([THEME_FILE]);
  });
});

const zTokens = [...read(THEME_FILE).matchAll(/--z-([\w-]+):\s*(\d+)\s*;/g)].map((m) => ({ name: m[1], value: Number(m[2]) }));

/**
 * 从 h5 照搬过来的大数值，都在各自父元素的叠放范围里，不和全局层比较。
 * 改成小数字要逐个确认父元素确实圈住了它；这里只减不增。
 */
const LEGACY_LOCAL_Z = [
  "features/betting/betting.scss: 1200",
  "features/games/list/list-header.tsx: 2001",
  "features/games/list/list-header.tsx: 2002",
  "features/login/announcement.module.scss: 1005",
  "features/login/announcement.module.scss: 1006",
  "features/login/me-input.module.scss: 100",
  "features/login/me-input.module.scss: 101",
  "features/notes/notes.module.scss: 100",
  "features/shell/with-header.module.scss: 999",
  "features/sport-detail/info/match-info.module.scss: 2001",
];

describe("层级", () => {
  it("主题里的层级从下到上排列", () => {
    expect(zTokens.length).toBeGreaterThan(0);
    expect(zTokens.map((t) => t.value)).toEqual(zTokens.map((t) => t.value).toSorted((a, b) => a - b));
  });

  it("规范文档的表格和主题里的定义一致", () => {
    const doc = read("agents/rules/quality-z-index.md").split("\n");
    const rows = zTokens.map((t) => `| \`--z-${t.name}\` | ${t.value} |`);
    expect(rows.filter((row) => !doc.some((line) => line.startsWith(row)))).toEqual([]);
  });

  it("100 及以上的层级用 var(--z-*)，不写数字", () => {
    const literal = /z-index:\s*-?(\d+)|zIndex:\s*-?(\d+)|(?<![\w-])-?z-(\d+)(?![\w-])/g;
    const found = sources
      .filter((file) => file !== THEME_FILE)
      .flatMap((file) =>
        [...withoutComments(file, read(file)).matchAll(literal)]
          .map((m) => Number(m[1] ?? m[2] ?? m[3]))
          .filter((value) => value >= 100)
          .map((value) => `${file}: ${value}`),
      );
    expect(found.toSorted()).toEqual(LEGACY_LOCAL_Z);
  });

  it("引用的层级变量都在主题里定义过", () => {
    const defined = new Set(zTokens.map((t) => t.name));
    const unknown = sources.flatMap((file) =>
      [...read(file).matchAll(/var\(--z-([\w-]+)\)|z-\(--z-([\w-]+)\)/g)].map((m) => m[1] ?? m[2]).filter((name) => !defined.has(name)).map((name) => `${file}: --z-${name}`),
    );
    expect(unknown).toEqual([]);
  });
});
