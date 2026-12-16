# About Me

同一张个人名片的三种实现。原生版本在构建阶段生成静态资料，React 保留字符画布，Vue 3 使用 Vapor。

| 应用                 | 本地启动         | 线上站点                                     |
| -------------------- | ---------------- | -------------------------------------------- |
| [HTML](apps/html/)   | `pnpm dev:html`  | [HTML 主页](https://html.huberyyang.site/)   |
| [React](apps/react/) | `pnpm dev:react` | [React 主页](https://react.huberyyang.site/) |
| [Vue 3](apps/vue3/)  | `pnpm dev:vue3`  | [Vue 主页](https://vue3.huberyyang.site/)    |

在仓库根目录使用 Node.js 24 或更新版本、pnpm 11.22.0。运行浏览器测试需安装 Google Chrome，发布测试需要 POSIX 环境和 Python 3.9+。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm verify
```

查阅[工程索引](.docs/README.md)、[命令表](.docs/COMMANDS.md)及[发布约定](.docs/DEPLOY.md)。字体授权见 [Anton OFL](packages/assets/public/licenses/Anton-OFL.txt)。
