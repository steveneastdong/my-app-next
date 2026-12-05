## 浏览器端的一次性取数用 useQuery

**Impact: HIGH**

客户端组件里“挂载或条件变化时取一次数”用 `@tanstack/react-query` 的 `useQuery`，不要再手写 `useEffect` + `let cancelled = false`。`QueryProvider` 在 `app/layout.tsx`，默认配置在 `lib/query.tsx`：失败不重试，切回窗口、恢复网络时不自动重新请求，`staleTime` 为 0（每次挂载、离开的页面再次显示时都重新请求）。这些默认值对应 h5 里普通 axios 调用的行为，不要在单个查询里随手改。

- `queryKey` 以模块名开头：`["sports", "match-count", daysKey]`。需要登录的数据带上 `enabled: isLogin`。
- 接口正常返回但 `code !== 0` 时，想保留上一次的数据就在 `queryFn` 里抛出；想按“没有数据”显示就返回空值。
- 条件变化时想先显示上一次的结果，用 `placeholderData: keepPreviousData`。
- 弹层这类“每次打开都从加载动画开始”的，用 `gcTime: 0`。
- 只取一次的（如服务端取数失败后的浏览器兜底），用 `staleTime: Infinity`。
- 用 `isError` 触发跳转、切换等动作时，要同时判断 `!isFetching`。之前成功过的查询重新请求期间，`isError` 仍是上一次失败的结果。

定时刷新分两种写法：

- 结果就是一份数据、条件一变就该重查的（如投注单实时赔率 `features/betting/core/use-live-odds.ts`），用 `useQuery` 的 `refetchInterval`。页面在后台时自动暂停，失败后照常按间隔再查。
- 刷新任务要把结果合并进已有状态、或者只是触发别的动作的（赛事列表只刷新屏幕上看得到的页、下单后跟踪订单结果等），继续用 `lib/use-polling.ts`。它带失败退避、回到前台补足剩余时间、关注后延迟刷新，这些是对齐 h5 时专门加的。

分页列表继续用 `lib/use-paged-list.ts`，不要换成 `useInfiniteQuery`：服务端给的第一页要直接用、页面隐藏后要保留已加载的内容、换条件要从第一页重新请求，这几条和它的缓存模型都对不上。下注、登录这类提交也不走这里。

**错误（请求失败过一次后，再进来会立刻被弹回滚球）：**

```tsx
const { isError } = useQuery({ queryKey: ["sports", "match-count", daysKey], queryFn, enabled: withDate });
useEffect(() => {
  if (isError) selectType(PlayType.Live);
}, [isError, selectType]);
```

**正确：**

```tsx
const { isError, isFetching } = useQuery({ queryKey: ["sports", "match-count", daysKey], queryFn, enabled: withDate });
const failed = isError && !isFetching;
useEffect(() => {
  if (failed) selectType(PlayType.Live);
}, [failed, selectType]);
```
