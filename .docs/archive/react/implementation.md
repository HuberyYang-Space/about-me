# React 个人主页实施计划

> 按已确认的 Vue3 f4e3e9d 对齐方案执行。主体验收与生产迁移分开记录。执行使用 superpowers:executing-plans。

**目标**　HTML 与 Vue3 视觉和交互对齐，优先压缩首访等待；React 对齐前景，保留动效背景及备案入口。

**架构**　HTML 保留静态标记、SCSS、少量 TypeScript；React 保留组件、Hooks 和原画布。两个仓库独立构建、独立验收、独立回滚，不增加跨仓运行时依赖。

**技术栈**　现有 pnpm 11.22.0、HTML 的 Vite 7、React 19 的 Vite 8、TypeScript、生产构建与 Chrome。测试沿用 Vue3 的 node:test + playwright-core 思路，新增测试依赖按兼容性核对，不升级现有依赖。

**标准与范围**　参照 Vue3 `f4e3e9d` 的 `src/pages/index.vue`、`src/components/Navigater.vue`、`src/style/main.css`、`uno.config.ts` 和 `.docs/PROGRESS.md` 首节。保留各站名称、顺序及品牌色。性能优化不改变头像内容。现有 Vue3 项目不做修改。

## 参照 H1 · 先拿到首屏收益

- 在 `tests/performance.mjs` 对照当前 8.58 MB 请求清单。断言 `avatarRequests === 1`、`avatarBytes <= 15000`、`faviconBytes <= 10000`、`cssGzip <= 6000`，记录首屏时延和姓名绘制。当前大图与样式应失败。
- 修改 `index.html`、`src/main.scss`、`src/assets/`、`public/fonts/` 和 `public/logo.svg`，引入 Vue3 的 256px WebP、64px PNG、Anton WOFF2 和 `public/licenses/Anton-OFL.txt`。静态路径交给 Vite 指纹化，避免小图标意外内联。保留原稿至非发布目录。去掉 AaSong、旧字体预加载及无调用方的地球图规则。字体 swap，联系方式用系统字。
- 静态 img 直接声明 65×65，避免懒加载。先保持自然发现，不默认额外 preload。阻断头像显示 HY，阻断字体文字可读。检查产物无多余原稿、无重复请求。外链 CSS 先保留，只有实测继续受请求阻塞才比较内联。
- 建议完整请求体量 ≤50 KB（含站标，文本 gzip），JS gzip ≤2 KB，FCP 和头像绘制中位数均 ≤300ms，姓名与头像间隔中位数 ≤100ms。若超预算，先核对逐资源时序，再决定是否加优先级。

## 参照 H2 · 静态结构与自适应卡片

- 在 `tests/homepage.mjs` 断言 320 宽下第一按钮左边界 ≥0、头像右边界 ≤320，横屏导航底部不超过姓名顶部；末行可滚动进入视口。先留旧版失败截图。
- `index.html` 用 zh-CN、description、nav/main/h1。文案按 Vue3 统一为“脚本编写, 网站开发”。`src/main.scss` 明确 border-box、系统字体、行高、链接与按钮重置。渐变、450px 上限、16px 外间距、卡片内容撑高、480px 以下头像 0.7 倍、顶部安全区和页面纵向滚动对照 Vue3。
- 以同视口、字号和设备像素比对比 Vue3，除版本标识外逐项核对标题、介绍、联系方式、头像、按钮、阴影与边距。保留白色姓名、0.5 阴影与深绿正文。

## 参照 H3 · 原生导航和动效

- `index.html` 直接声明当前 Html、to React、to Vue；四个社交链接包含图标、可访问名称、现有目标及新页隔离。删除 `src/main.ts` 中编号映射与窗口跳转。无 JS 下六个链接均可跳转。正常页面主体应有八个可聚焦入口。
- `src/main.scss` 导航可换行，当前项悬停白底、品牌深色文字和中心缩放下划线，颜色与线条过渡 600ms。其他链接悬停变色并下划线，焦点清楚。按下社交链接立即黄底黑图标，移入移出同步横向反色 200ms。
- 四层只过渡 transform，进出均由大环至头像延迟 400/800/1200/1600ms，各 500ms ease-in-out。卡片 500ms、姓名 600ms、前移 30px，移出无等待。仅在精细指针可悬停、宽度 ≥600px 且未减弱动态时开启整卡 3D。连续画面与实际时序同时验收。

## 参照 H4 · 复制和回归

- `index.html` 使用带可访问名称的复制按钮、可选文本和单个常驻 status。`src/main.ts` 从同一联系字段读取内容，使用明确 DOM 类型、操作序号及单个定时器。处理拒绝、API 缺失、重复操作与乱序。
- 按报告中的顶部提示要求复测成功和失败，检查首末可见行均为视口第 0px、桌面停靠 10px，小屏停稳后避开导航，全程 pointer-events 为 none。
- `package.json` 和 CI 加类型检查。执行 `pnpm lint`、`pnpm exec tsc --noEmit`、`pnpm build`、`pnpm test` 和 `node tests/performance.mjs`，复验 H1 预算与上述视口。

## 复核重点

1. **首访**　避免同一头像请求两次。禁用脚本后 HTML 的姓名、头像、介绍和原生链接仍可用。
2. **小屏**　320×568、360×740、390×844、667×375、1440×900、320 宽 200% 字号。导航、标题、头像、末行按钮和备案区不冲突，短屏能滚动。
3. **交互中断**　从展开到移出、快速往返、鼠标按下、触摸和减少动态效果均能落稳。不能仅靠静态截图验收动效。
4. **权限与竞争**　模拟拒绝、API 缺失、重复操作和旧请求晚返回；失败时仍能手选联系方式。
5. **发布中断**　损坏包、并发、切换前中断、切换后公网失败、旧页面加载资源、第三次轮换分别验证。真实服务器变更另行确认。

## 执行约定

- 每个任务先给对应旧行为写失败用例并确认失败原因，再改最少实现，复跑用例、lint、类型检查、构建、已通过的回归项和代码审查。通过后才能推进下一项。记录测试环境、实际值与待验项。仅在获得提交授权后分批提交，推送及部署另按授权执行。
- 进入每仓前先核对 `git status -sb`、`git fetch origin`、`git log --left-right --oneline dev...origin/main` 与 `git diff --stat dev origin/main`。若仍是相同文件树的两个提交，建议合入 origin/main 并验证无额外文件变化，避免重写本批提交。若有新改动，先复核范围。
- 每仓新增 `tests/homepage.mjs` 并接入 `pnpm test`，生产构建后启动本地 preview。新增 `tests/performance.mjs` 保存冷启动样本及资源预算。复用测试思路，按实际 DOM 和入口数编写断言。
- 全部性能目标是建议的本地验收预算。Chrome 新上下文，1440×900，每个版本至少 5 次，交替顺序，同一 80ms 响应等待和约 10 Mbps 共享下行。再做热缓存、4 Mbps 和高像素密度复测，公网另记，不能混算。

### Task 1: 固定背景边界，减轻首屏

- [x] `tests/homepage.mjs` 留存画布、双暗角、滚动与页脚位置基线。确认渲染画布铺满视口，前景变化不导致重新挂载。随机字符背景通过尺寸、参数和连续运行验收，前景对照时单独遮罩背景区域。
- [x] 保持 `src/components/LetterGlitch.tsx` 和其调用参数不变，保留现有黑底、速度 100、双暗角、smooth 与颜色。只移除未引用的地球图，核对无实际渲染调用。不得将 Vue 渐变替换到可见画布上。
- [x] `index.html` 和 `src/App.tsx` 引用同一指纹 WebP，初始文档预加载，组件指定 65×65 和 HY 回退。按 H1 处理字体、图标与许可。检查单次请求、真实目标 URL、失败回退、正文和画布均正常显示。
- [x] 建议完整请求体量 ≤120 KB，JS gzip ≤75 KB，头像和姓名绘制中位数各 ≤500ms，间隔中位数 ≤150ms。保留背景运行成本，不通过移除或延迟画布换取达标。

### Task 2: 独立前景和原有页脚

- [x] 对 `src/App.tsx`、`src/App.css`、`src/reset.css` 建立独立可滚动前景，背景保持原位置与视口大小，避免依赖拼写错误的定位值。限定 reset 的影响，避免 h1 和链接继承全局默认字号、颜色。按 H2 对齐卡片和文案。
- [x] 保留 `src/components/Footer.tsx` 两个备案链接，短屏时与前景一起可达，不覆盖按钮。复验所有视口，尤其 667×375、320 宽 200% 字号。页面主体八个键盘入口，含备案共十个。

### Task 3: 版本导航与四层交互

- [x] `src/components/Navigater/Navigater.tsx`、`Navigater.css` 使用当前 React、to Vue、to Html。沿用 H3 的语义与节奏，在暗背景保留可辨的浅色链接、悬停与焦点。
- [x] `src/App.tsx` 只渲染 circle2–5，图标、标题和 URL 合为单条记录，移除索引 switch。四个社交目标、按下反馈、圆环进出和减少动态效果按 H3 逐项复验。

### Task 4: 提示状态和回归

- [x] 在 `src/App.tsx` 或独立的 `src/components/CopyFeedback.tsx` 中使用明确字段联合类型，useRef 保存计时器和操作序号，卸载时清理。重渲染不重建背景，提示按 H4 对齐。
- [x] 模拟先失败后成功、旧 Promise 晚返回、间隔 1.15s 重复复制，断言第二次后 1.45s 提示仍可见。验证卸载后不更新状态。
- [x] 运行 `pnpm lint`、`pnpm build`（含 tsc -b）、`pnpm test`、`node tests/performance.mjs`。无新增警告，背景已有 6 条警告单列观察，不改组件或禁用规则。

### Task 5: 发布与验收

- [x] 页面验收后，分别给两仓 `.github/workflows/deploy.yml` 补冻结安装、lint、类型、生产构建、Chrome 冒烟、预算和发布测试。工作流仅允许最新 main 发布。按项目区分并发组，发布过程防中途取消，使用运行号隔离上传。
- [x] 参考 Vue3 的 `scripts/release.py`、`tests/test_release.py` 和 `deploy/homepage.conf`，两站分别配置域名、版本目录、锁、首页识别规则、旧资源回读与资源清单。HTML 核验静态正文和 /fonts/，React 核验 #root、旧头像与 TTF。保留字体许可并验证所有产物引用。
- [ ] 用 `python3 -B -m unittest discover -s tests -p 'test_*.py'` 验证损坏包、并发中断、相同内容、切换失败回滚和第三版淘汰。验证首页每次重新校验、指纹资源长期缓存、缺失资源 404、上版资源仍可用。
- [ ] 已获授权，独立审查后到 server 项目核对真实根目录、Nginx、证书、权限和磁盘。每站独立 A/B 原子切换，保留当前与上一版，Actions 归档建议 7 天，公网逐资源验收失败回切。先 HTML 后 React，不同时操作两个生产站。
