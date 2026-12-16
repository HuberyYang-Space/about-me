# 本地开发

从根目录执行 `pnpm install --frozen-lockfile`。在根目录运行 `pnpm run dev:html`、`pnpm run dev:react` 或 `pnpm run dev:vue3`，也可从应用目录运行 `pnpm dev`。端口冲突时先确认监听进程归属。三个应用分别使用 5173、5174、5175，预览端口为 4173、4174、4175。

[公共 ESLint 配置](../tooling/eslint/base.mjs)由各应用扩展。HTML 处理静态模板和 SCSS，React 启用 Hooks，Vue 启用 SFC 和 UnoCSS。测试使用 Node 内置运行器。编辑器推荐 ESLint 和 Vue Official。应用和根配置分别检查各自的范围。

提交时 Husky 调用 lint-staged 和 commitlint。每端从自己的工作目录修复暂存文件，提交说明遵循 Conventional Commits。开发分支合入 dev 后再提升至 main。生产切换前遵循[发布清单](DEPLOY.md)。
