# my-app-next Agent 文档索引

- **[../AGENTS.md](../AGENTS.md)** - 主指南（该做什么、不该做什么、命令、结构）
- **[commands.md](commands.md)** - 命令参考
- **[knowledge-base.md](knowledge-base.md)** - 业务知识
- **[skills/](skills/)** - 技能包（React / Next 最佳实践、组件组合模式、界面规范）

`.claude/rules` 和 `.claude/skills` 是指向 `agents/rules`、`agents/skills` 的软链接，改这里即可。`CLAUDE.md` 是指向 `AGENTS.md` 的软链接。

## 规则索引

文件名前缀就是分类。新增规则时复制 [rules/_template.md](rules/_template.md)，并在这里加一行。

### 架构（architecture，影响：CRITICAL）

- [architecture-module-boundaries](rules/architecture-module-boundaries.md) - 下层不能引用上层，业务模块之间互不引用
- [architecture-thin-routes](rules/architecture-thin-routes.md) - app/ 只做组装
- [architecture-feature-structure](rules/architecture-feature-structure.md) - 模块内部结构统一：core/ 放数据层，样式放在组件旁边
- [architecture-hidden-routes](rules/architecture-hidden-routes.md) - 离开的页面只是被隐藏，状态要自己清

### 质量（quality，影响：CRITICAL）

- [quality-h5-parity](rules/quality-h5-parity.md) - 行为以 h5 为准
- [quality-sanitize-html](rules/quality-sanitize-html.md) - 后端返回的 HTML 先过滤再渲染
- [quality-code-comments](rules/quality-code-comments.md) - 注释用中文，只写“为什么”
- [quality-no-reformatting](rules/quality-no-reformatting.md) - 不要重新格式化文件
- [quality-styles](rules/quality-styles.md) - 样式里的数字都按设计稿的 px 写（SCSS 和 Tailwind）
- [quality-design-tokens](rules/quality-design-tokens.md) - 颜色、渐变和投影用设计变量，不写字面量
- [quality-z-index](rules/quality-z-index.md) - 全局层级用五个 --z-* 变量，组件内部写小数字

### 数据（data，影响：HIGH）

- [data-server-fetch](rules/data-server-fetch.md) - 公开数据在服务端取并缓存，失败返回 null
- [data-login-data-client-only](rules/data-login-data-client-only.md) - 需要登录的数据只在浏览器里请求
- [data-storage-keys](rules/data-storage-keys.md) - 本地存储键名用 lib/storage.ts 的常量
- [data-api-error](rules/data-api-error.md) - 请求失败统一是 ApiError，用 kind 判断原因
- [data-client-query](rules/data-client-query.md) - 浏览器端的一次性取数用 useQuery

### 测试（testing，影响：HIGH）

- [testing-what-to-test](rules/testing-what-to-test.md) - 纯函数写单测，交互在浏览器里验证

### CI 与 Git（ci，影响：HIGH）

- [ci-checks-before-commit](rules/ci-checks-before-commit.md) - 提交前跑 lint、typecheck、test
- [ci-git-workflow](rules/ci-git-workflow.md) - Git 流程

### 参考（reference，影响：LOW）

- [reference-local-dev](rules/reference-local-dev.md) - 本地开发环境
- [reference-file-locations](rules/reference-file-locations.md) - 关键文件位置
