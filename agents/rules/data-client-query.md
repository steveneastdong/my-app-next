## 浏览器端的一次性取数用 useQuery

**Impact: HIGH**

客户端组件里“挂载或条件变化时取一次数”用 `@tanstack/react-query` 的 `useQuery`，不要再手写 `useEffect` + `let cancelled = false`。`QueryProvider` 在 `app/layout.tsx`，默认配置在 `lib/query.tsx`：失败不重试，切回窗口、恢复网络时不自动重新请求，`staleTime` 为 0（每次挂载、离开的页面再次显示时都重新请求）。这些默认值对应 h5 里普通 axios 调用的行为，不要在单个查询里随手改。

- `queryKey` 以模块名开头：`["sports", "match-count", daysKey]`。需要登录的数据带上 `enabled: isLogin`。
- 接口正常返回但 `code !== 0` 时，想保留上一次的数据就在 `queryFn` 里抛出；想按“没有数据”显示就返回空值。
- 条件变化时想先显示上一次的结果，用 `placeholderData: keepPreviousData`。
- 弹层这类“每次打开都从加载动画开始”的，用 `gcTime: 0`。
- 只取一次的（如服务端取数失败后的浏览器兜底），用 `staleTime: Infinity`。
- 用 `isError` 触发跳转、切换等动作时，要同时判断 `!isFetching`。之前成功过的查询重新请求期间，`isError` 仍是上一次失败的结果。

轮询（`lib/use-polling.ts`）、分页列表（`lib/use-paged-list.ts`）、下注和登录这类提交暂时不走这里。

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
