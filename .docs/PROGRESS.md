# 工程进度

## 2026-12-16 三端合仓

- P0–P1　基线 HTML 1428d3f、React 4b399f4、Vue3 f4e3e9d。三份分支及标签备份验证通过。保留原合并父节点，初次导入时逐树比较一致。基线 21 项浏览器和 32 项发布检查通过。
- P2–P3　统一 11 项公用工具和锁文件。冻结安装、依赖校验、三端构建、lint 零警告、类型检查通过。实测暂存样本被修复，未暂存样本未改动，非法提交被拒绝。校正 Antfu 对 Node 测试的导入建议。
- P4　验证根与模块命令、端口、增量构建、单站清理和只读格式检查。开发与预览均返回目标页面。
- P5　四种视口 1440×900、390×844、320×568、667×375 进行脱敏前景对照。React 隐藏随机背景后逐像素一致，HTML 和 Vue3 最大单通道差异 2/255。1000×720 另采集三站动效各 320、344、319 帧，抽查进退、复制反馈和 React 动态背景。生产构建和开发页面均验证资源加载。
- P6　运行 pnpm run test:perf。HTML、React、Vue3 首屏分别为 36561、97447、81369 B，头像绘制中位数为 236、304、288ms。模拟网络参数见[测试标准](TESTING.md)。
- P7　pnpm run test:deploy 通过 2 项 Node 和 38 项 Python 检查。使用临时路径与本地响应替身，实测原产物、候选产物依次发布和回切，三站均通过。未连接服务器。
- P8　独立导出和全分支审查见本轮交付记录。GitHub Actions、生产切换、公网和手机真机尚未验证。

### 干净导出复验

使用 git archive 导出提交 079ec68，pnpm install --frozen-lockfile 与 pnpm run verify 通过。Node 34 项、Python 38 项。首屏资源与 P6 一致，头像冷访问绘制中位数为 248、296、288ms。使用 macOS 上的 Chrome，复用 pnpm 本机内容缓存，未复用安装目录。

### 独立审查与最终复验

审查范围为 1428d3f 至 cef369a。发布前检查和隔离验证发现四项重要问题，已在 3937f7c 修复。

1. 对多余参数和缺少目标的回滚请求，在调用 gh 前拒绝。本地替身确认错误参数不会派发。
2. 发布工作流启用 queue: max，避免后到的手工任务顶替等待中的主线任务。已检查工作流配置，实际排队待远端验证。
3. 回滚与发布均校验操作编号。针对同一 SHA 的旧发布重试、旧回滚重试增加三端回归。
4. 在切换事务内更新验收基线，写入失败时恢复原站点，三端均模拟了写入失败。

补充 Vue 资源不可用验证。临时产物替换头像兜底文字后用例失败，正常构建通过。将导入文件的 CRLF 统一为 LF，原生 git diff --check dev HEAD 通过。Vue 的 AGENTS.md 原文保持不变，部署链接指向根工作流。

最终从 3937f7c 干净导出执行 pnpm install --frozen-lockfile、包含 pnpm run verify 的全站发布准备和归档解包。37 项 Node、44 项 Python 检查通过，零 lint 警告。实际三个发布包均通过相应站点的文件与引用校验。使用本机 Chrome 和模拟网络，未实测远端 CI、真实发布、手机真机。

| 应用  | 首屏字节 | 头像绘制中位数 | 姓名绘制中位数 |
| ----- | -------: | -------------: | -------------: |
| HTML  |    36553 |          236ms |          220ms |
| React |    97447 |          308ms |          308ms |
| Vue3  |    81369 |          276ms |          276ms |

三端均验证五次冷访问各一次头像请求，热访问使用缓存。

### 生产接管与验收

2026-12-16，停用 React 和 Vue3 旧仓的发布入口并确认队列为空。提交 6e1479f 通过 [dev CI](https://github.com/HuberyYang-Space/about-me/actions/runs/49700358529) 和 [main 发布 #44](https://github.com/HuberyYang-Space/about-me/actions/runs/49705849640)。三站独立切换至 1000044-1，验收基线均指向该提交。以下仅记录切换时状态，回滚前按[发布流程](DEPLOY.md)重新核实版本。

| 站点  | 当前槽位 | 上一版本 | 线上首页测试 |
| ----- | -------- | -------- | -----------: |
| HTML  | a        | 43-1     |            8 |
| React | b        | 28-1     |            9 |
| Vue3  | a        | 35-1     |            5 |

- 从 GitHub 重新克隆并核对三条历史及 html-v1.0.0、vue3-v1.0.0 标签。主目录执行 pnpm install --frozen-lockfile、pnpm run verify 通过，Node 37 项、Python 44 项。按[模拟网络标准](TESTING.md)复测，三端头像绘制中位数依次为 240、312、288ms。
- pnpm run deploy:verify 通过。在临时检出中将首页和集成用例指向生产域名，Chrome 通过上表 22 项和跨端 4 项，含无脚本 HTML、资源失败、模拟剪贴板、键盘操作、圆环时序和 React 背景。抽查三站各 203 帧录制中的交互画面及 390×844 视口。未使用手机真机，未主动回滚生产版本。
- 三站共 21 个公网文件与 Actions 发布包逐字节一致，Vue3 的两份 gzip 解压后和原文件一致。首页 no-cache，头像 12458 B，冷访问一次请求，热访问传输 0 B。
- 清理旧站目录和对应迁移配置备份后，nginx -t、三站公网文件比对和 pnpm run deploy:verify 再次通过。保留各站正常的双槽位回滚机制。

## 2026-12-16 精简命令与部署

- 根命令从 84 条减至 25 条，见[命令表](COMMANDS.md)。部署实现保留[工作流](../.github/workflows/deploy.yml)和[切换脚本](../scripts/release/activate.py)。先前记录中的增量命令、发布编号、验收基线和手动回滚命令仅适用于旧版。
- 本地执行 `pnpm install --frozen-lockfile`、`pnpm run build` 和 `pnpm run verify` 通过，ESLint 零警告，类型检查、34 项 Node 和 26 项 Python 测试通过。三端开发服务均返回 HTTP 200。按[模拟网络标准](TESTING.md)测得 HTML、React、Vue3 首屏 36553、97447、81369 B，头像绘制中位数 232、300、288ms。
- 在干净导出中离线冻结安装，运行 `pnpm run eslint:fix` 和工作流的三个单站验证分支，每次只生成对应 dist。通过 gh 替身核对三个部署入口的仓库、main 分支及目标站。临时副本中 16 个命令与工作流配置回退样本均被测试拦截。
- 用真实构建结果在临时目录模拟上传和公网响应，验证单站、全量、内容不变、途中失败停止及重试。当前首页缺失时拒绝覆盖备用目录。独立审查发现回切本身失败时可能丢失备用版本，三端均先复现再复验，现保留恢复现场并阻止后续覆盖。
- 本轮仅本地验收，未推送、连接生产主机或触发远端 Actions。新工作流的真实上传和公网切换待后续发布验证。

### 2026-12-16 新工作流生产验收

- [首次全量发布 #46](https://github.com/HuberyYang-Space/about-me/actions/runs/49711938973) 上传成功，SSH 步骤在切换前失败。ssh-action v1.2.5 把 TARGET 覆盖为工具路径。重放复现后改用 DEPLOY_SITE，补充回归测试，全量与三个单站参数均传递正确。修复提交 00701e9 的 [dev CI](https://github.com/HuberyYang-Space/about-me/actions/runs/49712422962) 通过 35 项 Node 和 26 项 Python 测试。
- [main 全量发布 #47](https://github.com/HuberyYang-Space/about-me/actions/runs/49712674169) 和 `pnpm run deploy:react` 触发的[单站发布 #48](https://github.com/HuberyYang-Space/about-me/actions/runs/49712992124) 均通过构建、上传与公网首页验收。产物相同，HTML、React、Vue3 仍使用 a、b、a。六个槽位的目录编号和文件校验值均未变。发布锁空闲，incoming 和切换临时目录无残留，nginx -t 通过。
- 从独立构建比对 21 个公网文件，均一致。Vue3 的两份 gzip 仅操作系统标记与本机不同，解压内容一致。Chrome 正式域名测试通过 HTML 8 项、React 9 项、Vue3 5 项、跨端 4 项，单站发布后再次核对三站文件及 React 9 项。三站头像冷访问各请求一次，热访问传输 0 B。抽查桌面连续录制和 390×844 模拟视口，未使用手机真机。
- 本次验证覆盖真实全量和 React 单站发布。未为测试修改线上内容或强制轮换槽位，实际切换和失败回退沿用隔离演练结果。
