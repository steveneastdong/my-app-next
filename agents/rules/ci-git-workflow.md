---
title: Git 流程
impact: HIGH
tags: ci, git, commit
---

## Git 流程

**Impact: HIGH**

- 只在用户要求时提交。未经要求不要推送。
- 不直接在 `main` 上提交。先开分支，前缀用 `feat/`、`fix/`、`refactor/`、`chore/`。
- 提交信息用中文，第一行说清改了什么，正文说明原因。
- “提交并合并”的意思是：开分支、提交，然后 `git merge --ff-only` 合回 `main`。
- 不要强推，不要改写已有提交。
- 不要提交 `.env.local`、密钥、token。
