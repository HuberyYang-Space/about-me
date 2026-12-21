# 三站导航与复制提示实施计划

按定稿在当前 dev 工作树依次实施。保留独立构建、原生入口、三站卡片布局和资源预算。使用现有 CSS、TypeScript、Vue Vapor、React 和 Playwright，不增加依赖。

## 导航

- [x] 在 tests/integration/homepage.test.mjs 的九档视口测量实际文字中心及基线、顺序和当前项。先用旧构建验证能检出偏移。保留极窄宽度折行和键盘焦点检查。
- [x] 在 packages/styles/src/layout.css 统一三列。桌面左 20、上 16，750px 及以下左 12、上 10，外框最大 316×46。改 HTML 模板与两端 Navigater，依次为 HTML、Vue3、React。图标不挤动文字，静止误差 ≤1px。
- [x] 三站构建并运行跨站和首页测试。核对无脚本导航、悬停回位、键盘、重播、最小化、放大文字及卡片上沿。

## 复制

- [x] 在 tooling/testing/homepage.mjs 检查邮箱和电话指针、提示尺寸和顶边进退，核实旧版失败。保留剪贴板异常、续时和迟到请求验证。
- [x] packages/styles/src/feedback.css 共用位置、可见性和动效，各站按定稿实现外观。HTML 黄票券缩至约 131×44，Vue3 玻璃胶囊约 129×44，React 终端约 156×40。保留 2s 续时、失败及头像提示原行为。
- [x] 复测昼夜、窄屏、连续操作和减少动画。运行根目录 pnpm run verify 与 node tooling/testing/runtime.mjs，检查生产构建、连续画面和差异，独立评审后修正并复验，更新进度。
