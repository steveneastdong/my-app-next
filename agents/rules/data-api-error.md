---
title: 请求失败统一是 ApiError，用 kind 判断原因
impact: HIGH
tags: data, request, error-handling
---

## 请求失败统一是 ApiError，用 kind 判断原因

**Impact: HIGH**

`lib/request.ts` 的 `post` / `send` 和 `lib/fb-api.ts` 的 `fbPost` 失败时只抛 `ApiError`（`lib/api-error.ts`）。h5 的 axios 封装在这些地方 reject 的是字符串、响应体、`{ name: "logout" }` 等不同形状，这里不要照搬，也不要在调用方猜形状。调用方主动取消的请求仍是原生的 `AbortError`。

- 要显示后端文案：`apiErrorMessage(e) ?? 兜底文案`。
- 只在后端报错（500 / 24）时提示（对应 h5 的 `typeof err === "string"`）：`busyMessage(e)`。
- 登录已失效、请求层已经提示过：`isSessionEnded(e)`，不要再弹一次。
- 其他情况看 `e.kind`，各取值的含义写在 `ApiErrorKind` 的注释里。
- 请求层新增一种失败时，加一个 `kind`，不要抛别的东西。

接口正常返回但 `code !== 0` 的业务失败不抛错，照旧读 `res.msg`。

**错误（猜错误的形状）：**

```typescript
} catch (e) {
  if ((e as { name?: string })?.name === "logout") return;
  toast.error(typeof e === "string" ? e : (e as { msg?: string })?.msg ?? "Lỗi");
}
```

**正确：**

```typescript
} catch (e) {
  if (isSessionEnded(e)) return;
  toast.error(apiErrorMessage(e) ?? "Lỗi");
}
```
