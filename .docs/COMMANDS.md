# 命令表

在根目录执行 `pnpm run <命令>`。单站命令直接调用对应应用的脚本。

| 操作     | HTML           | React           | Vue3           |
| -------- | -------------- | --------------- | -------------- |
| 启动     | dev:html       | dev:react       | dev:vue3       |
| 构建     | build:html     | build:react     | build:vue3     |
| 测试     | test:html      | test:react      | test:vue3      |
| 类型检查 | typecheck:html | typecheck:react | typecheck:vue3 |
| ESLint   | eslint:html    | eslint:react    | eslint:vue3    |
| 发布     | deploy:html    | deploy:react    | deploy:vue3    |

| 全仓命令   | 用途                                                 |
| ---------- | ---------------------------------------------------- |
| build      | 构建三端                                             |
| test       | 公共包、发布演练、三端构建和首页测试、跨端集成测试   |
| eslint     | 检查公共代码和三端代码，零警告                       |
| eslint:fix | 自动修复及格式化                                     |
| typecheck  | 检查三端和公共包                                     |
| verify     | 检查依赖、ESLint、类型，运行 test 并串行测量三端性能 |
| prepare    | 安装依赖时初始化 Husky                               |

在应用目录用 `pnpm run lint` 检查代码。预览和性能测试使用已有 dist，先运行 `pnpm run build`，再运行 `pnpm run preview` 或 `pnpm run test:perf`。单端完整验证使用 `pnpm run verify`，清理使用 `pnpm run clean`。发布前查阅[发布流程](DEPLOY.md)。
