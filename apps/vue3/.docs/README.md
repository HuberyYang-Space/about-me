# about-me-vue3 协作目录

这是 Hubery Yang 个人主页的 Vue 3 版本。站点地址以[项目 README](../README.md) 为准，首页提供个人介绍、联系方式、社交入口，以及 React 和 HTML 两个版本的切换入口。

## 代码入口

| 要处理的内容                           | 从这里查起                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| 个人介绍、头像、联系方式复制与社交按钮 | [首页](../src/pages/index.vue)                                                        |
| Vue、React 与 HTML 版本之间的导航      | [Navigater.vue](../src/components/Navigater.vue)                                      |
| 首页布局、字体和交互动效               | [全局 CSS](../src/style/main.css) 和 [UnoCSS 配置](../uno.config.ts)                  |
| 应用挂载和路由                         | [main.ts](../src/main.ts)、[App.vue](../src/App.vue) 和 [router.ts](../src/router.ts) |
| 文件路由、自动导入、SVG 和压缩         | [Vite 配置](../vite.config.ts)                                                        |
| 构建与服务器部署                       | [GitHub Actions 工作流](../.github/workflows/deploy.yml)                              |

首页使用 Vue Vapor，导航为普通 Vue 组件，应用入口通过 `vaporInteropPlugin` 与普通 Vue 组件互操作。路由由 Vue Router 的 Vite 插件根据 `src/pages/` 生成。样式采用 UnoCSS Wind3、Attributify 和全局 CSS，构建用字体、头像和站点图标在 [`src/assets/`](../src/assets/)，原稿在 [`artwork/`](../artwork/)，字体许可在 [`public/licenses/`](../public/licenses/)。

## 本地开发

包管理器版本与脚本以 [package.json](../package.json) 为准。CI 使用 `node@lts` 和 `pnpm install --frozen-lockfile`，推送 `main` 时会构建并部署 `dist/`。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm build
pnpm test
python3 -B -m unittest discover -s tests
```

`pnpm dev` 会自动打开浏览器。构建后可用 `pnpm preview` 预览产物。`pnpm test` 使用本机 Google Chrome 检查生产产物。部署测试依赖支持文件锁的 POSIX 系统与 Python 3.9+。首次发布与回滚见[发布说明](DEPLOY.md)。

接续任务时查阅[进度记录](PROGRESS.md)中的基线、验收结果和待验项，当前行为以代码和实测为准。
