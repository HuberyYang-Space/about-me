# 开发指南

## 环境

使用 Node.js 24 或更高版本，pnpm 版本按[根配置](../package.json)的 `packageManager` 安装。每个新检出或 worktree 都在根目录执行 `pnpm install --frozen-lockfile`。浏览器测试使用本机 Google Chrome，全仓发布测试需要支持 `fcntl` 的 POSIX 环境和 Python 3.9 及以上版本。手动派发部署还需要已登录的 GitHub CLI。

## 根目录命令

执行 `pnpm run <命令>`。开发和预览使用固定端口，冲突时先确认监听进程归属。

| 操作            | [HTML](../apps/html/package.json) | [React](../apps/react/package.json) | [Vue3](../apps/vue3/package.json) |
| --------------- | --------------------------------- | ----------------------------------- | --------------------------------- |
| 开发 / 预览端口 | 5173 / 4173                       | 5174 / 4174                         | 5175 / 4175                       |
| 启动            | dev:html                          | dev:react                           | dev:vue3                          |
| 构建            | build:html                        | build:react                         | build:vue3                        |
| 测试            | test:html                         | test:react                          | test:vue3                         |
| 类型检查        | typecheck:html                    | typecheck:react                     | typecheck:vue3                    |
| ESLint          | eslint:html                       | eslint:react                        | eslint:vue3                       |
| 发布            | deploy:html                       | deploy:react                        | deploy:vue3                       |

| 全仓命令   | 用途                                                 |
| ---------- | ---------------------------------------------------- |
| build      | 构建三端                                             |
| test       | 公共包、发布演练、三端构建和首页测试、跨端集成测试   |
| eslint     | 检查公共代码和三端代码，零警告                       |
| eslint:fix | 自动修复及格式化                                     |
| typecheck  | 检查三端和公共包                                     |
| verify     | 检查依赖、ESLint、类型，运行 test 并串行测量三端性能 |
| prepare    | 安装依赖时初始化 Husky                               |

## 应用目录命令

- 使用 `pnpm run dev` 启动，`pnpm run check` 执行 lint、格式检查和类型检查。单独检查用 `lint`、`format:check`、`typecheck`，修复用 `lint:fix` 或仅调整排版的 `format`。
- `pnpm run test` 先构建再执行首页测试。单独运行 `preview`、`test:smoke` 或 `test:perf` 使用已有的 `dist`，先执行 `pnpm run build`。完整验收用 `pnpm run verify`，清理构建和缓存用 `pnpm run clean`。
- `pnpm run deploy` 派发当前应用的生产部署，发布的是 main 分支。操作前核对[发布流程](DEPLOY.md)。

## 依赖与提交

[工作区配置](../pnpm-workspace.yaml)采用严格 Catalog、单锁文件和 `no-downgrade` 策略。多个模块共用的直接依赖走默认 Catalog，专属依赖使用 html、react、vue、unocss 命名组。使用方显式声明依赖，内部包通过 `workspace:*` 连接。

TypeScript 保持 6.x，Vue 保留支持 Vapor 的预发布版本。获准升级时，在 Catalog 调整精确版本，复核配置中的发布时长与信任策略例外。执行 `pnpm install`，检查锁文件和 peer 依赖，再运行 `pnpm run verify`。

三端扩展[公共 ESLint 配置](../tooling/eslint/base.mjs)，分别处理 HTML 和 SCSS、React Hooks、Vue SFC 和 UnoCSS。提交时 Husky 调用 lint-staged 和 commitlint，按应用目录处理暂存文件，提交说明遵循 Conventional Commits。
