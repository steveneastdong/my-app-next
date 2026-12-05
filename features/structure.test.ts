import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** 模块内部结构的约定，见 agents/rules/architecture-feature-structure.md */
const ROOT = fileURLToPath(new URL(".", import.meta.url));
const modules = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const filesOf = (name: string) => readdirSync(`${ROOT}${name}`, { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/"));

/** 数据层的固定文件名：请求、服务端取数、两端共用的接口定义、类型、常量、状态 */
const DATA_LAYER = /(^|\/)(api|server|shared|types|constants|store)\.tsx?$/;

describe("features 模块内部结构", () => {
  it.each(modules)("%s 有 core/，数据层文件都在里面", (name) => {
    const files = filesOf(name);
    expect(files.some((f) => f.startsWith("core/"))).toBe(true);
    expect(files.filter((f) => DATA_LAYER.test(f) && !f.startsWith("core/"))).toEqual([]);
  });

  it.each(modules)("%s 的 core/ 里没有样式文件", (name) => {
    expect(filesOf(name).filter((f) => f.startsWith("core/") && f.endsWith(".scss"))).toEqual([]);
  });
});

const PROJECT = fileURLToPath(new URL("..", import.meta.url));
const IMAGE = /\.(png|jpe?g|gif|webp|svg)$/;
const walk = (dir: string) => readdirSync(`${PROJECT}${dir}`, { recursive: true, encoding: "utf8" }).map((f) => `${dir}/${f.replaceAll("\\", "/")}`);
const images = ["assets", "features"].flatMap(walk).filter((f) => IMAGE.test(f));
const sources = ["app", "features", "ui", "domain", "lib", "styles"].flatMap(walk).filter((f) => /\.(tsx?|s?css)$/.test(f) && !f.endsWith(".test.ts"));

/** 业务模块算到 features/<模块>，其余算到顶层目录 */
const ownerOf = (file: string) => file.split("/").slice(0, file.startsWith("features/") ? 2 : 1).join("/");

/** 图片 → 引用它的源文件。只认 @/ 和相对路径，后端地址和拼出来的路径不算；注释掉的不算 */
const usersOf = new Map<string, string[]>();
for (const file of sources) {
  const text = readFileSync(`${PROJECT}${file}`, "utf8").replace(/\/\*[\s\S]*?\*\/|(?<![:\w])\/\/[^\n]*/g, "");
  for (const m of text.matchAll(/["'(]((?:@\/|\.{1,2}\/)[^"'()\s]+\.(?:png|jpe?g|gif|webp|svg))["')]/g)) {
    const target = m[1].startsWith("@/") ? m[1].slice(2) : posix.join(posix.dirname(file), m[1]);
    usersOf.set(target, [...(usersOf.get(target) ?? []), file]);
  }
}

describe("图片跟着使用者走", () => {
  it("引用的图片都存在", () => {
    expect([...usersOf.keys()].filter((target) => !images.includes(target))).toEqual([]);
  });

  it("没有没人引用的图片", () => {
    expect(images.length).toBeGreaterThan(0);
    expect(images.filter((image) => !usersOf.has(image))).toEqual([]);
  });

  it("只有一个模块用的在那个模块的 assets/ 里，其余在根目录的 assets/ 里", () => {
    const misplaced = images.flatMap((image) => {
      const owners = [...new Set((usersOf.get(image) ?? []).map(ownerOf))];
      const home = owners.length === 1 && owners[0].startsWith("features/") ? `${owners[0]}/assets/` : "assets/";
      return image.startsWith(home) ? [] : [`${image} 应放在 ${home}（使用者：${owners.join("、")}）`];
    });
    expect(misplaced).toEqual([]);
  });
});
