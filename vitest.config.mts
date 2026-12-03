import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// 目前只测纯函数（数据整理、规则判断），用 node 环境即可
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { environment: "node", include: ["**/*.test.ts"], exclude: ["node_modules/**", ".next/**"] },
});
