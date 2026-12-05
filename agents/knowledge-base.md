# 业务知识

这里记录产品和代码库的背景知识。编码规则见 [`rules/`](rules/)。

## 项目是什么

2Q 的 H5 站点，用 Next.js 重写。原项目是 `../game-sport-h5`，两边对接同一套后端。目标是功能一致，行为有疑问时以 h5 为准。界面文案是越南语，代码注释是中文。

## 登录

- 登录态与 h5 一致：`token`、`userName` 存在 localStorage，服务端渲染时拿不到。
- 两个站点和 App 内嵌页共用这份数据，所以键名不能改。
- 登录过期、全站维护由 `lib/request.ts` 统一弹窗处理，业务代码不要重复提示。

## 接口

- 浏览器始终请求同源的 `/member/*`、`/file/*`，由 Next 转发到后端（`next.config.ts` 的 `rewrites`）。
- 接口成功时 `code === 0`。失败时错误信息在 `msg` 里，被拒绝的请求抛出的是 `{ code, msg }` 对象，不是字符串。
- 体育赛事数据来自 FB 数据源（`lib/fb-api.ts`），服务地址和令牌由会员接口下发。

## 游戏模块

- 大厅是 `/games`，整页静态预渲染。
- 厂商游戏列表沿用 h5 的地址 `/games?category=1&supplier=1/PG`，在服务端改写到 `/games/list/[category]/[gameType]/[platform]`。
- 进入游戏的接口 `/casino/forwardGame` 有三种返回：
  - `get`：游戏地址，用 iframe 打开。CMD、AFB 两个厅不能放进 iframe，整页跳转。
  - `form`：PTSS 的登录表单参数，拼成跳转地址。
  - `html`：PG 等厂商的 token，用 `render-html.ts` 的启动页模板渲染。
- 全屏游戏容器是 `/h5`，上面有可拖动的浮标（充值、返回）。

## 体育与投注

- 模块顺序是 体育列表 → 赛事详情 → 注单，投注单被它们共用。
- 盘口类型（欧盘、港盘等）存在 localStorage，默认欧盘。
- 订单结果靠 WebSocket 推送，没有配置时只靠轮询。

## 路由

- `app/(site)/` 里是所有页面，`(site)` 是路由分组，不出现在地址里，共用底部导航和弹窗等外壳。
- 根路径 `/` 在 `next.config.ts` 里跳到 `/sports`。
- 离开的页面会被隐藏保留而不是卸载，见 [architecture-hidden-routes](rules/architecture-hidden-routes.md)。
