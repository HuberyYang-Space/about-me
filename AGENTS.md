# about-me-vue3 协作指南

- 首次接手时查阅[项目概览](.docs/README.md)。续做时查看[进度记录](.docs/PROGRESS.md)中的验收和待验项。
- 修改页面路径时，核对 [`src/pages/`](src/pages/) 与 [Vite 的文件路由配置](vite.config.ts)。涉及 Vapor 组件互操作时，核对 [`src/main.ts`](src/main.ts) 中的 `vaporInteropPlugin`。
- 修改应用代码后运行 `pnpm lint` 和 `pnpm build`，把实测结果记入[进度记录](.docs/PROGRESS.md)。
- 推送 `main` 会触发[线上部署](.github/workflows/deploy.yml)。
