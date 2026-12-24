# 发布与回滚

## 触发与范围

[CI](../.github/workflows/ci.yml) 对非 main 分支推送和 PR 运行全仓验证。先确认 dev 通过，再快进 main。

- **全量发布**。推送 main 触发[部署工作流](../.github/workflows/deploy.yml)。变更全部匹配 `**/*.md` 或根目录 `.docs/**` 时跳过。其他推送执行 `pnpm run verify`，通过后依次发布 HTML、React、Vue3。
- **单站发布**。在根目录用已认证的 GitHub CLI 执行 `pnpm run deploy:html`、`pnpm run deploy:react` 或 `pnpm run deploy:vue3`。只验证并发布选中应用。命令成功仅表示已派发，结果见 [Actions](https://github.com/HuberyYang-Space/about-me/actions/workflows/deploy.yml)。

部署任务串行执行，检出执行时的 main。工作流使用 SERVER_HOST、SERVER_USERNAME、SERVER_SSH_KEY 和 SERVER_HOST_FINGERPRINT。站点参数用 `DEPLOY_SITE` 传递，避免 SSH Action 覆盖 `TARGET`。构建产物和[切换脚本](../scripts/release/activate.py)一次上传到主站 incoming 下的本次运行目录，切换脚本退出时清理。

[公共构建插件](../tooling/vite/homepage.ts)按应用目录自动标记站点。全仓验证与服务器切换前使用同一函数检查站点归属、公共许可证和实际引用的静态资源。切换脚本按 Manifest 所在目录检查安装图标。图标应为同目录的 PNG，漏传、空文件或越界引用都会阻止切换。

## 切换与回滚

[HTML](../deploy/html/homepage.conf)、[React](../deploy/react/homepage.conf)、[Vue3](../deploy/vue3/homepage.conf) 各自维护 a、b 两个目录。产物与当前版本相同时只复验公网首页，保留备用版本。内容变化时写入备用目录，原子切换 `current`，再比对公网首页。

检查失败时脚本尝试恢复该站原有目录和指向，停止后续发布。已成功的站点保持不变。若中断或恢复失败留下 `.switch-*`，脚本会阻止再次切换。先核对两个槽位和暂存内容，再恢复现场。

手动回退前确认发布队列空闲，核对目标站 `current` 和另一槽位的 `site` 内容。在服务器将 `current` 原子切回上一槽位并复验公网首页。
