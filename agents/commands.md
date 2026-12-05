# 命令参考

包管理器是 pnpm。

## 开发

- `pnpm install` - 安装依赖
- `pnpm dev` - 开发服务器，连测试环境后端，http://localhost:3000
- `pnpm dev:prod` - 开发服务器，连**线上**后端，http://localhost:3002（真实数据，见 [reference-local-dev](rules/reference-local-dev.md)）

## 检查

- `pnpm lint` - ESLint，包含模块依赖方向规则
- `pnpm lint <路径>` - 只检查某个目录或文件
- `pnpm typecheck` - 先 `next typegen` 生成路由类型，再 `tsc --noEmit`
- `pnpm test` - 跑全部单测（vitest）
- `pnpm test <文件名>` - 跑某个文件的单测
- `pnpm test <文件名> -t "<用例名>"` - 跑某个用例
- `pnpm test:watch` - 监听模式

## 构建

- `pnpm build` - 生产构建（用 `.env.production`）。开发服务器运行时不要执行
- `pnpm start` - 启动生产构建

## 提交前

```bash
pnpm lint && pnpm typecheck && pnpm test
```
