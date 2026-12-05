import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** 设计变量的约定，见 agents/rules/quality-design-tokens.md */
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

  it("卡片投影用 var(--shadow-card)，不照着数值再写一遍", () => {
    const shadow = /0 calc\(3 \* var\(--h5-px\)\) calc\(20 \* var\(--h5-px\)\) 0 var\(--color-glow\)/;
    expect(sources.filter((file) => shadow.test(read(file)))).toEqual([]);
  });

  it("设计稿 px 的换算系数只在主题里定义一次", () => {
    const defines = sources.filter((file) => /--(?:spacing|h5-px)\s*:/.test(read(file)));
    expect(defines).toEqual([THEME_FILE]);
  });
});
