---
title: 不要重新格式化文件
impact: MEDIUM
tags: quality, formatting, diff
---

## 不要重新格式化文件

**Impact: MEDIUM**

项目没有配置 prettier，不要运行它，也不要顺手调整缩进、引号、换行。各文件保持原有的缩进风格（有的是 tab，有的是空格）。一次改动只包含和任务有关的行，方便审阅。

**错误：** 修一个 bug 的提交里夹带了整个文件的缩进变化。

**正确：** diff 里只有修 bug 需要的那几行。
