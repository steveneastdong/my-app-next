import { readdirSync } from "node:fs";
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
