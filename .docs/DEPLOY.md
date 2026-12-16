# 发布与回滚

[CI](../.github/workflows/ci.yml) 对非 main 分支推送和 PR 运行全仓验证。先确认 dev 通过，再快进 main。

- 推送 main 触发[部署工作流](../.github/workflows/deploy.yml)。仅改 Markdown 或根目录 .docs 时跳过部署。其他推送执行 `pnpm run verify`，通过后依次发布 HTML、React、Vue3。
- 单站发布用 `pnpm run deploy:html`、`pnpm run deploy:react` 或 `pnpm run deploy:vue3`。需要已认证的 GitHub CLI，选中应用执行自己的 verify。命令成功仅表示已派发，结果见 [Actions](https://github.com/HuberyYang-Space/about-me/actions/workflows/deploy.yml)。
- 所有任务串行执行，检出执行时的 main。使用现有 SERVER_HOST、SERVER_USERNAME、SERVER_SSH_KEY、SERVER_HOST_FINGERPRINT。构建结果和[切换脚本](../scripts/release/activate.py)一次上传到主站 incoming 下的本次运行目录，切换脚本退出后清理。

[HTML](../deploy/html/homepage.conf)、[React](../deploy/react/homepage.conf)、[Vue3](../deploy/vue3/homepage.conf) 各自维护 a、b 两个目录。内容相同只检查公网首页。内容变化时写入备用目录，原子切换 current，并比对公网首页。检查失败时恢复该站原有目录和指向，停止后续发布，已成功的站点保持不变。

需要手动回退时，先确认发布队列空闲，核对目标站 current 和另一槽位的 site 内容，在服务器将 current 原子切回上一槽位并复验首页。旧版本的 tag、checked、latest 已停用。若异常中断留下 .switch-*，先核对两个槽位和暂存内容再恢复。
