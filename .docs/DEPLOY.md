# 发布与回滚

## 发布入口

三个站点由 [about-me](https://github.com/HuberyYang-Space/about-me) 统一发起发布。先推送 dev 并检查 CI，再将通过的提交快进至 main。历史接管记录见[工程进度](PROGRESS.md)。

三个域名沿用独立的 A/B 目录。服务器配置分别见 [HTML](../deploy/html/homepage.conf)、[React](../deploy/react/homepage.conf) 和 [Vue3](../deploy/vue3/homepage.conf)。排查发布失败时，核对目标站的 current、a/b、latest、incoming 写权限和磁盘空间。连接异常时检查 Actions 的 SERVER_HOST、SERVER_USERNAME、SERVER_SSH_KEY、SERVER_HOST_FINGERPRINT 配置及服务器指纹。

## 日常发布

[部署工作流](../.github/workflows/deploy.yml)读取每站 current/checked 的成功 SHA，与本次 main 比较。首次没有记录或提交不可达时保守发布。共享改动全量验收，纯测试与文档改动不触发站点切换。所有选中应用验证通过后才按 HTML、React、Vue3 顺序执行。每站上传前再次核对远端 main，旧任务退出后下一轮仍从各站成功基线比较。

自动与手工任务共同排队等待，发布和回滚都检查操作编号，拒绝过期任务。回滚时上一槽位的目标编号与本次操作编号独立。操作编号为 1000000 加工作流运行号，后接尝试号。发布包在 Actions 保留 7 天。服务器持锁核对 SHA-256、文件清单和站点标识，切换后逐文件比对公网内容。相同产物仅推进验收记录。每站只轮换 a/b，失败时自动回切当前站点并停止后续发布，已成功的其他站点保持。异常中断若残留 .switch-*，须先核实 current 以及临时目录，切勿直接删除。

## 手工操作

在根目录通过已认证的 gh 调用 `pnpm run deploy`、`pnpm run deploy:all` 或 `pnpm run deploy:html`。这些指令派发远端 main 的工作流，命令成功仅表示派发成功。使用 `pnpm run deploy:status` 查看结果，使用 `pnpm run deploy:verify` 独立检查公网。

回滚前核对上一槽位 tag，使用 `pnpm run rollback:react 28-1` 这类单站命令，示例编号必须替换为实际值。验收通过后记录当时的 main，避免无关改动重新发布已撤回的内容。后续需修正源代码或手动重发该站。
