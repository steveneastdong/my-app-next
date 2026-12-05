# my-app-next 开发指南（给 AI Agent）

你是这个项目的资深工程师。这是 2Q 的 H5 站点，用 Next.js 16 重写，目标是功能与 `../game-sport-h5` 一致。你重视类型安全、和 h5 的行为一致，以及小而容易审阅的改动。

回复用中文。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 要做

- 改业务逻辑前先读 `../game-sport-h5` 里对应的文件，行为以 h5 为准
- 写 Next 相关代码前先读 `node_modules/next/dist/docs/` 里对应的文档
- 类型导入用 `import type { X }`
- 用提前返回减少嵌套
- 多个模块共用的代码：含业务的放 `domain/`，不含业务的界面组件放 `ui/`，其余放 `lib/`
- 公开数据在各模块的 `core/server.ts` 里用 `"use cache"` 取，失败返回 `null`
- 模块内部按统一结构放：数据层在 `core/`，样式在组件旁边，见 [architecture-feature-structure](agents/rules/architecture-feature-structure.md)
- 共用的本地存储键名用 `lib/storage.ts` 的常量，登录信息走 `lib/session.ts`
- 请求失败只会是 `ApiError`，用 `lib/api-error.ts` 的 `kind` 和辅助函数判断，不要猜错误的形状
- 后端返回的 HTML 用 `sanitizeHtml` 过滤后再渲染
- 修 bug 先复现，改完在同一个地方验证；界面改动在浏览器里实际操作验证
- 注释用中文，只解释**为什么**，见 [quality-code-comments](agents/rules/quality-code-comments.md)

## 不要做

- 不要用 `as any`、`@ts-ignore` 绕过类型
- 不要让下层引用上层（`lib ← ui ← domain ← features ← app`），业务模块之间不要互相引用（`shell` 除外）
- 不要改本地存储键名的值，不要改和 h5 一致的接口参数和地址形式
- 不要运行 prettier，不要顺手重排文件格式
- 不要在开发服务器运行时执行 `next build`
- 不要对线上后端做真实登录、过验证码、下真实注单
- 不要读取或输出 `token` 的值
- 不要提交密钥、token、`.env.local`
- 不要写复述代码的注释

## 命令

完整列表见 [agents/commands.md](agents/commands.md)。常用：

```bash
pnpm lint         # ESLint，含模块依赖方向规则
pnpm typecheck    # 生成路由类型后 tsc --noEmit
pnpm test         # 单测（vitest）
pnpm dev          # 测试环境后端，localhost:3000
pnpm dev:prod     # 线上后端，localhost:3002（真实数据）
```

## 边界

### 总是做
- 提交前跑 `pnpm lint`、`pnpm typecheck`、`pnpm test`
- 改动只包含和任务有关的行
- 测试时写进 localStorage 的数据，测完清掉

### 先问
- 新增依赖
- 删除文件
- 改 `next.config.ts`、`eslint.config.mjs` 的模块依赖规则、CI 配置
- 有意做得和 h5 不一样
- 提交、合并、推送
- 重启用户自己开着的开发服务器（3002）

### 绝不做
- 提交密钥或 `.env.local`
- 强推或改写已有提交
- 对线上后端做真实登录或真实下注
- 杀掉用户的开发服务器

## 项目结构

```
app/                路由，只做组装
  (site)/           所有页面，共用底部导航、弹窗等外壳
  api/health/       部署连通性检查
features/           业务模块
  shell/            外壳：顶部栏、底部导航、客服、用户信息
  betting/          投注单
  sports/           体育列表页
  sport-detail/     赛事详情
  notes/            注单
  login/            登录
  games/            游戏大厅、列表、进入游戏
domain/             多个业务模块共用的业务代码：体育（类型、赔率、投注单状态）、钱包；不依赖 features
ui/                 不含业务的通用界面组件：弹窗、加载、错误页、数字键盘、轮播 Banner；只依赖 lib
lib/                各模块共用的基础代码，不依赖 features、domain 和 ui
styles/h5/          从 h5 迁移来的全局样式和 SCSS mixin
assets/             两个以上模块共用的图片；只有一个模块用的在 features/<模块>/assets/
agents/             Agent 文档：规则、命令、业务知识、技能包
```

模块依赖方向：

```
分层：      lib ← ui ← domain ← features ← app
业务模块：  彼此平级，互不引用；只有外壳 shell 可以被其他模块引用
```

更多位置见 [reference-file-locations](agents/rules/reference-file-locations.md)。

## 技术栈

- **框架**：Next.js 16（App Router，开启 `cacheComponents` 和 `partialPrefetching`）
- **语言**：TypeScript（strict），React 19
- **状态**：zustand
- **浏览器端取数**：@tanstack/react-query，只用于一次性取数，见 [data-client-query](agents/rules/data-client-query.md)
- **样式**：从 h5 迁移来的是 SCSS Modules（设计稿 750 宽，长度写 `calc(N * var(--h5-px))`，直接写的 px 是真实像素）；新写的组件可以用 Tailwind，数字按设计稿 px 写，见 [quality-styles](agents/rules/quality-styles.md)；颜色、渐变、投影、全局层级用 `app/globals.css` 里的设计变量，见 [quality-design-tokens](agents/rules/quality-design-tokens.md)、[quality-z-index](agents/rules/quality-z-index.md)
- **测试**：vitest（node 环境，只测纯函数和请求层）
- **包管理**：pnpm

## 提交检查清单

- [ ] `pnpm lint` 通过
- [ ] `pnpm typecheck` 通过
- [ ] `pnpm test` 通过
- [ ] 界面改动已在浏览器里验证
- [ ] 行为和 h5 一致，不一致的地方在注释里写了原因
- [ ] 没有夹带格式化改动
- [ ] 在分支上提交，提交信息是中文
- [ ] 没有提交密钥

## 卡住时

- 先看 h5 里是怎么做的
- 先修类型错误，再看测试失败
- 页面全部 404 时，多半是开发服务器的路由表坏了，请用户重启
- 复杂任务先给一个简短的计划
- 拿不准时问，不要做大范围的猜测性修改

## 扩展文档

- **[agents/README.md](agents/README.md)** - 规则索引
- **[agents/rules/](agents/rules/)** - 分条的工程规则
- **[agents/commands.md](agents/commands.md)** - 命令参考
- **[agents/knowledge-base.md](agents/knowledge-base.md)** - 业务知识
