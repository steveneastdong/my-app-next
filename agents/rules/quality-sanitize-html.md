---
title: 后端返回的 HTML 先过滤再渲染
impact: HIGH
tags: quality, security, xss
---

## 后端返回的 HTML 先过滤再渲染

**Impact: HIGH**

公告等内容是后台录入的 HTML。渲染前必须经过 `lib/sanitize-html.ts` 的 `sanitizeHtml`。

**错误：**

```tsx
<div dangerouslySetInnerHTML={{ __html: notice.content }} />
```

**正确：**

```tsx
<div dangerouslySetInnerHTML={{ __html: sanitizeHtml(notice.content) }} />
```
