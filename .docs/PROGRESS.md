# 工程进度

## 当前状态

HTML、React、Vue3 共用一个 pnpm 工作区，分别构建和部署。[根协作指南](../AGENTS.md)适用于三个应用。开发与验收入口见[工程索引](README.md)。

## 最近验收

- 2026-12-17 测试专项 R01–R16。三端独立及根目录 `pnpm run verify` 通过，含 41 项 Node、30 项 Python 测试。隔离验证单站范围、全量发布中断及相同产物复验。反向检查覆盖头像重传、预算越界、复制乱序、资源漏拦、无脚本入口、气泡与下缘横移、短视口裁切及 React 背景停播。Chrome 模拟触控，未使用手机真机。
- 三端首页测试共用 [测试场景](../tooling/testing/homepage.mjs)，含各端入口从 712 行降至 359 行。R17、R18 暂不调整。本机重复类型检查中位耗时 React 0.77 秒、Vue3 1.12 秒，三端预算扫描合计约 8 毫秒，保留独立命令和预算检查。
- 2026-12-17 修复模拟触控测试漏拦 GitHub 个人页导致的偶发弹窗超时。三端均复现旧规则漏拦，改用 HTTPS 正则并校验导航地址、次数和顺序。保留 3 秒阈值，本机 Chrome 模拟触控每端重复 10 轮，60 次弹窗通过，另测三端全部 33 个入口无漏拦。根目录 `pnpm run verify` 通过，含 36 项 Node、26 项 Python 测试。
- 2026-12-17 三端卡片按钮采用 B 稿「中心开合」。两排按钮从中间向外抬起，从两端向内归位，点击区域跟随按钮移动。根目录 `pnpm run verify` 通过，含 36 项 Node、26 项 Python 测试。集成测试覆盖进退顺序、快速折返、图标中心命中和减少动态效果，触屏站点与社交弹窗分页面验证。
- 本机 Chrome 1440×900，常速及 CPU 4 倍降速下回放三端按钮进退与横扫，帧间隔 P95 为 16.7～16.8ms，长任务为 0。复核三端连续画面，320×568、390×710、667×375 模拟触控共 63 项通过，未使用手机真机。
- 2026-12-17 基于 `ca5d5a7` 优化按钮切换和 React 字符背景。根目录 `pnpm run verify` 通过，36 项 Node、26 项 Python 测试通过。默认模拟网络下 HTML、React、Vue3 的 FCP 中位数为 228、328、296ms，头像为 244、328、296ms。并发验收时 HTML 社交弹窗曾超时一次，原 3 秒阈值单独复测 8 次和全仓重跑均通过。
- 本机 Chrome 159，1440×900，CPU 4 倍降速。七个站点首尾往返 3 次，144 次指针移动、36 次跨项，三端布局次数分别从 220、191、196 降至 38。React 帧间隔 P95 从 50ms 降至 16.7ms，长任务从 15 次降至 0 次。另测每端 880 次合成进入，节点和监听器数量稳定。复核快速折返、淡出中重入、头像与复制提示连续画面，63 项模拟触控通过。React 固定随机序列，6 种设备像素比各对比初始及第 2、8、31 轮，24 组画布像素摘要与原版一致。
- 2026-12-17 三端社交和站点按钮采用 A 稿「透光下缘」。根目录 `pnpm run verify` 通过，含 36 项 Node、26 项 Python 测试。模拟网络下 HTML、React、Vue3 的头像绘制中位数分别为 244、312、292ms。
- 本地 Chrome 对照定稿并回放三端连续画面，复验同排横扫、折返、气泡居中与退场、头像分层及复制提示。修正快速切换时气泡底板闪断和短视口裁切。320×568、390×710、667×375 模拟触控共 63 项通过，未使用手机真机。
- 2026-12-17 三端七站入口 `f9e48f6` 已上线。`cf7cf65` 修正不同字体换行后测试坐标可能超出视口的问题，保留气泡防裁切断言。根目录 `pnpm run verify`、[dev CI #9](https://github.com/HuberyYang-Space/about-me/actions/runs/49821566585) 和 [main 全量发布 #50](https://github.com/HuberyYang-Space/about-me/actions/runs/49822080191) 通过。生产切换日志确认 HTML、React、Vue3 分别启用 b、a、b。21 个公网文件与构建逐字节一致，另两份 gzip 解压后相同。
- Chrome 线上首轮并发检查中 HTML、React 各一次导航超时，保持原阈值串行及并发复测均通过 26 项。七个外链实测均返回 HTTP 200。每站三次独立首访均仅请求一次头像，热缓存复测传输 0 B。已回放三端悬停、折返、头像分层、复制提示及 React 背景录像。320×568、390×710、667×375 模拟触控 63 项通过，未使用手机真机。
- 2026-12-16 本地文档整理。三个应用目录分别启动只读新会话，均未调用工具，自动加载的 13 条项目规则与根文件一致。核对 25 条根命令、文档链接和三份归档的 Git 目录树，均通过。
- `pnpm install --frozen-lockfile` 和 `pnpm run verify` 通过，ESLint 零警告，类型检查、三端构建、35 项 Node 和 26 项 Python 测试通过。按默认模拟网络测得 HTML、React、Vue3 的头像绘制中位数分别为 244、312、276ms。
- 2026-12-16 提交 `ef34033` 通过 [dev CI #6](https://github.com/HuberyYang-Space/about-me/actions/runs/49722982135) 和 [main 全量发布 #49](https://github.com/HuberyYang-Space/about-me/actions/runs/49723236203)。移除 Vue3 旧工作流软链接触发全量发布。三站产物未变，发布日志未记录槽位切换。
- 独立导出后运行 `pnpm run build`，21 个公网文件逐字节一致，Vue3 两份 gzip 解压内容一致。临时副本将首页与集成测试指向正式域名，Chrome 通过 26 项。三端头像冷访问各请求一次，热访问传输 0 B。移动端使用模拟视口，未使用手机真机。

## 待办事项

暂无未完成的实施项。发布前按[发布流程](DEPLOY.md)核对变更范围和实际槽位。

## 历史里程碑

- 2026-12-15 合仓前的文档和截图保留在当前仓库的 Git 历史中，按原目录查看 [HTML](https://github.com/HuberyYang-Space/about-me/tree/1428d3fe7903d6dae4d27781b37b8341527fa6ea/.docs)、[React](https://github.com/HuberyYang-Space/about-me/tree/4b399f48f8b056d59333a3a5516359cc4872c5ca/.docs)、[Vue3](https://github.com/HuberyYang-Space/about-me/tree/f4e3e9d56026aed50b212e068e83207488cc3006/.docs)。
- 2026-12-16 按[合仓计划](https://github.com/HuberyYang-Space/about-me/blob/88b40bdafa4b3ce623ec1231c659e2e0f3f6cadc/.docs/plans/2026-12-16-monorepo.md)完成迁移，[发布 #44](https://github.com/HuberyYang-Space/about-me/actions/runs/49705849640) 接管三站。随后精简命令和部署流程，修复 SSH Action 的变量冲突。详见[原始验收记录](https://github.com/HuberyYang-Space/about-me/blob/88b40bdafa4b3ce623ec1231c659e2e0f3f6cadc/.docs/PROGRESS.md)。
- 精简后的工作流已通过[全量发布 #47](https://github.com/HuberyYang-Space/about-me/actions/runs/49712674169) 和 [React 单站发布 #48](https://github.com/HuberyYang-Space/about-me/actions/runs/49712992124) 验证。失败回切在隔离环境验证。
