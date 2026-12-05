# my-app-next

2Q 的 H5 站点，用 Next.js 重写的版本。目标是功能与 `../game-sport-h5` 保持一致，对接同一套后端；界面文案是越南语，代码注释是中文。

技术栈：Next.js 16（App Router，开启 `cacheComponents`）、React 19、TypeScript、zustand、SCSS Modules、vitest。

> Next.js 16 的 API 和约定与旧版本差别较大，写 Next 相关代码前先看 `node_modules/next/dist/docs/`（见 `AGENTS.md`）。

## 开发

```bash
pnpm install
pnpm dev          # 测试环境后端，http://localhost:3000
pnpm dev:prod     # 线上后端，http://localhost:3002（注意：是真实数据）
```

| 命令 | 作用 |
| --- | --- |
| `pnpm lint` | ESLint，包含模块依赖方向规则 |
| `pnpm typecheck` | 生成路由类型后跑 `tsc --noEmit` |
| `pnpm test` | 单测（vitest，只测纯函数和请求层） |
| `pnpm build` / `pnpm start` | 生产构建 / 启动 |

推送到 `main` 或提 PR 时，GitHub Actions 会跑 lint、typecheck、test 和一次生产构建（`.github/workflows/ci.yml`）。Node 版本以 `.nvmrc` 为准。依赖更新由 Dependabot 每周开 PR（`.github/dependabot.yml`）。

## 环境变量

`.env.development` 是测试环境（`pnpm dev`），`.env.production` 是线上环境（`pnpm build`、`pnpm start`、`pnpm dev:prod`）。临时指向别的后端时复制 `.env.example` 为 `.env.local`。各变量的说明见 `.env.example`。

| 变量 | 说明 |
| --- | --- |
| `APP_PROXY_MEMBER` | **必需**，缺少时启动和构建直接报错。会员接口域名。浏览器请求同源的 `/member/*`，由 Next 转发；服务端渲染时直连 |
| `APP_FILE_URL` | **必需**，同上。静态文件域名，浏览器请求 `/file/*` 时转发到这里 |
| `NEXT_PUBLIC_WEBSOCKET_URL` | 订单结果推送地址，不配置时只靠轮询 |
| `NEXT_PUBLIC_IMG_CDN` | 静态图 CDN，不配置时用 h5 里写死的地址 |
| `HEALTH_CHECK_TOKEN` | `/api/health?token=...` 的口令，只在部署平台里配置 |

## 目录结构

```
app/                路由。只做组装：取服务端数据、放 Suspense、引用 features 里的组件
  (site)/           所有页面，共用底部导航、弹窗等外壳；error.tsx 是页面出错时的兜底
  api/health/       部署连通性检查
features/           业务模块
  shell/            外壳：顶部栏、底部导航、客服、用户信息
  betting/          投注单
  sports/           体育列表页
  sport-detail/     赛事详情
  notes/            注单（未结算、已结算、游戏注单、公告）
  login/            登录、风控验证、登录公告
  games/            游戏大厅、列表、进入游戏
domain/             多个业务模块共用的业务代码，不依赖 features
  sports/           体育：类型、常量、赔率、投注单状态、加入投注单、赛事列表请求、比赛秒表
  wallet.ts         钱包余额
ui/                 不含业务的通用界面组件：弹窗、加载、错误页、数字键盘、轮播 Banner；只依赖 lib
lib/                各模块共用的基础代码，不依赖 features、domain 和 ui
  request.ts        浏览器端请求（登录过期、维护等统一处理）
  api-error.ts      请求失败时抛出的唯一错误类型 ApiError
  server.ts         服务端取数（失败返回 null，由浏览器兜底）
  session.ts        登录信息（存在 localStorage）
  storage.ts        localStorage / sessionStorage 的键名
  fb-api.ts         FB 体育数据源
styles/h5/          从 h5 迁移来的全局样式和 SCSS mixin
assets/             两个以上模块共用的图片；只有一个模块用的在 features/<模块>/assets/
```

### 模块内部结构

每个业务模块都是同一个形状：

```
features/<模块>/
  core/             数据层：api.ts（浏览器请求）、server.ts（服务端取数）、shared.ts（两端共用的接口定义）、
                    types.ts、constants.ts、状态、纯函数和单测；不放界面组件和样式
  <界面区域>/       组件多的模块按界面区域分子目录；组件少的平铺在模块根目录
  <模块>-view.tsx   模块入口
  styles/           整个模块共用的全局样式表（h5 迁来的 .scss）
  assets/           只有这个模块用的图片
```

组件专用的 `.module.scss` 放在组件旁边。数据层文件名只出现在 `core/` 里，图片只放在使用它的模块里，由 `features/structure.test.ts` 检查。

### 模块依赖方向

```
分层：      lib ← ui ← domain ← features ← app
业务模块：  彼此平级，互不引用；只有外壳 shell 可以被其他模块引用
```

下层不能引用上层：`lib` 不能引用 `ui`、`domain` 和 `features`，`ui` 不能引用 `domain` 和 `features`，`domain` 不能引用 `features`。业务模块之间互不引用，`shell` 除外。违反的引用会被 ESLint 报错（规则在 `eslint.config.mjs`）。多个模块都要用的代码往下沉：含业务的放 `domain`，不含业务的界面组件放 `ui`，其余放 `lib`。

## 约定

- **数据获取**：不需要登录的公开数据在各模块的 `core/server.ts` 里用 `"use cache"` + `cacheLife` + `cacheTag` 取，失败返回 `null`，页面再让浏览器请求一次。需要登录的数据只在浏览器里请求（token 在 localStorage，服务端拿不到）。
- **缓存标签**：`h5-shell`、`h5-games`、`h5-games-{类型}-{厂商}`、`h5-sports`、`h5-sports-language`、`h5-sport-detail`、`h5-fb-api-url`。
- **登录态**：与 h5 一致，`token` / `userName` 存在 localStorage，读写走 `lib/session.ts`。需要登录的页面用 `RequireLogin` 包住，在浏览器里判断后跳转。
- **样式**：h5 的设计稿宽 750，SCSS 里设计稿上的 28px 写成 `calc(28 * var(--h5-px))`，直接写的 px 是真实像素；`fontStyle` 等 mixin 可以直接用。颜色、渐变、投影等设计变量只在 `app/globals.css` 的 `@theme` 里定义，SCSS 里写 `var(--color-primary)`、`var(--shadow-card)`。新写的组件也可以用 Tailwind：主题在 `app/globals.css`，`p-24`、`fs-28`、`radius-8` 等数字同样是设计稿上的 px，颜色用同一套变量名（`text-primary`、`bg-bg-chung`）。
- **与 h5 对照**：迁移来的代码在注释里写了对应的 h5 文件（“对应 h5 xxx”）。行为以 h5 为准，有意不一致的地方在注释里说明。
- **本地存储键名**：不要手写字符串，用 `lib/storage.ts` 里的常量；键名的值要和 h5 一致，不能改。
