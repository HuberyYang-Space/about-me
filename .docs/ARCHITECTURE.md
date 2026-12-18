# 应用架构

## 共享内容

- [个人资料](../packages/profile/src/index.ts)统一维护姓名、介绍、联系方式、社交、站点和版本链接。[站点交互](../packages/profile/src/site-links.ts)单独处理鼠标、键盘和触控提示。内容会随构建公开，不要填写私密资料。
- [公共资源](../packages/assets/)提供 WebP 头像、字体、站点图标、SVG 和字体许可证。[原始设计素材](../artwork/)不参与发布。
- [共享样式](../packages/styles/src/index.css)统一卡片、导航间距、动效、复制反馈和字体。背景、页面布局和导航主题由各端维护。

## 三端入口

- **HTML** 的 [Vite 配置](../apps/html/vite.config.ts)将转义后的文案、联系方式和内联 SVG 注入[静态模板](../apps/html/index.html)。[浏览器脚本](../apps/html/src/main.ts)负责交互增强，禁用脚本后仍应显示姓名、头像并可访问版本、社交和站点链接。
- **React** 的 [App.tsx](../apps/react/src/App.tsx)管理卡片交互，保留[备案页脚](../apps/react/src/components/Footer.tsx)。[字符动画背景](../apps/react/src/components/LetterGlitch.tsx)独立管理画布和动画循环，修改前景时检查背景播放是否连续。
- **Vue3** 的[首页](../apps/vue3/src/pages/index.vue)使用 Vapor，[导航](../apps/vue3/src/components/Navigater.vue)使用普通 Vue 组件。两者依赖 [main.ts](../apps/vue3/src/main.ts) 注册的 `vaporInteropPlugin`。修改页面路径时，同时检查 [Vite 文件路由及首页同步加载规则](../apps/vue3/vite.config.ts)和 [router.ts](../apps/vue3/src/router.ts) 引入的自动路由。[入口](../apps/vue3/index.html)首绘前读取 `about-theme`，仅接受 `dark` 作为暗色标记。[页面样式](../apps/vue3/src/style/main.css)管理布局、日夜主题和卡片入场，保留 [UnoCSS 配置](../apps/vue3/uno.config.ts)，当前首页不引入生成样式。Vite 构建关闭未使用的 Options API。引入依赖选项式 API 的组件前，先恢复对应编译开关。
- **Vue3 互动区** 在卡片首帧后异步加载[场景](../apps/vue3/src/playground/scene.ts)和对应 CSS。首页管理主题和卸载，场景只在专用容器内创建本地 SVG、按钮和动效，按卡片留白定位。相机和播放器只做视觉反馈。加载失败时保留卡片和备用主题开关。

## 构建、验证与发布

- [公共 Vite 插件](../tooling/vite/homepage.ts)处理标题、资源路径和许可证。React 和 Vue3 的 SVG 转换分别使用各自的框架运行时。每端独立输出 `dist`，运行时无需访问其他站点。
- [工作区脚本](../scripts/workspace/)检查依赖声明。[ESLint](../tooling/eslint/) 和 [TypeScript](../tooling/typescript/) 提供公共配置。[测试工具](../tooling/testing/)负责体积与性能测量，[全仓测试](../tests/)覆盖共享逻辑、发布和跨端集成，各端首页测试位于对应应用的 `tests/`。
- [站点配置](../deploy/)按应用分开，[发布脚本](../scripts/release/activate.py)负责切换和失败恢复。发布前核对[工作流与回滚步骤](DEPLOY.md)。
