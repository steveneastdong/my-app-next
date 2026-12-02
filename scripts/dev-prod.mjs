// 用线上后端启动开发服务器：pnpm dev:prod
// next dev 默认加载 .env.development（测试环境）；进程里已有的环境变量优先于 .env 文件，
// 所以先把 .env.production 读进环境变量，再启动 next dev。
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

process.loadEnvFile(fileURLToPath(new URL("../.env.production", import.meta.url)));

const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], { stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
