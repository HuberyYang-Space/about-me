# 应用架构

## 共享内容

- [个人资料](../packages/profile/src/index.ts)统一维护姓名、介绍、联系方式、社交、站点和版本链接。[站点交互](../packages/profile/src/site-links.ts)处理鼠标、键盘和触控提示，Vue3 在链接激活时接入镜片动效。[复制反馈控制器](../packages/profile/src/clipboard.ts)统一处理异步返回顺序、提示定位、续时和卸载清理。内容会随构建公开，不要填写私密资料。
- [公共资源](../packages/assets/)提供 WebP 头像、字体、站点图标、SVG 和字体许可证。[原始设计素材](../artwork/)不参与发布。
- 三端共用[首屏布局](../packages/styles/src/layout.css)和[复制反馈](../packages/styles/src/feedback.css)。导航固定为 HTML、Vue3、React，图标使用文字左侧预留空间。三站分别定义成功提示外观和入退场时长，共享控制器区分成功、失败与普通信息。
- 卡片宽度上限 450px，左右各留 16px，默认高度 526px，垂直居中并至少留出 70px 给导航。装饰所需的额外高度通过第四行 `--extra` 提供，不参与首屏居中。Vue3 使用[玻璃卡片样式](../apps/vue3/src/style/glass.css)和 Anton 字体，React 在应用内维护终端样式和 SVG 点阵字形。

## 三端入口

- **HTML** 的 [Vite 配置](../apps/html/vite.config.ts)将转义后的文案、联系方式和内联 SVG 注入[静态模板](../apps/html/index.html)。[浏览器脚本](../apps/html/src/main.ts)负责交互增强，禁用脚本后仍应显示姓名、头像并可访问版本、社交和站点链接。
- **HTML 弹力桌面** 的昼夜和三种配色组合在绘制前从本地白名单恢复。入口保留复制、气泡和配色切换，首帧后通过 Vite 生成的模块地址加载[场景](../apps/html/src/playground/scene.ts)。[布局](../apps/html/src/playground/layout.ts)先在文档片段中定位本地 SVG，再一次挂载。CSS 负责漂浮，Web Animations 负责点击与回弹。[滑板](../apps/html/src/playground/skate.ts)和粒子共用[按需画布](../apps/html/src/playground/effects.ts)。[交互入口](../apps/html/src/playground/motion.ts)协调拖动、追视和中断，[投篮计分](../apps/html/src/playground/basketball.ts)与[贴纸存取](../apps/html/src/playground/stickers.ts)独立处理。切到后台、调整窗口或开启减少动态效果时停止相关动作。
- **React** 的 [App.tsx](../apps/react/src/App.tsx)协调个人名片、[本地命令](../apps/react/src/components/Terminal.tsx)、[时钟](../apps/react/src/components/StatusBar.tsx)及最小化视图。[动效控制](../apps/react/src/effects/motion.ts)管理开场、头像扫描和卡片透视。[字符背景](../apps/react/src/effects/matrix.ts)使用单个可见画布，分帧绘制字符纹理，整张交换。[投影采样](../apps/react/src/effects/projection.ts)按需读取 SVG 像素，前景更新不得重建背景。页面进入后台或减弱动效的静态帧绘制完成后，释放备用纹理，恢复时按需重建。
  - 输入 `-h` 或 `/help` 查看内置命令。终端仅处理本地白名单命令，不执行用户脚本。点击左上角返回名片，右上角最小化显示字符骷髅。
  - 只有头像触发全卡扫描。减少动态效果时跳过开场，画布不可用时仍可访问名片、链接和终端。
- **Vue3** 的[首页](../apps/vue3/src/pages/index.vue)使用 Vapor，[导航](../apps/vue3/src/components/Navigater.vue)使用普通 Vue 组件。两者依赖 [main.ts](../apps/vue3/src/main.ts) 注册的 `vaporInteropPlugin`。修改页面路径时，同时检查 [Vite 文件路由及首页同步加载规则](../apps/vue3/vite.config.ts)和 [router.ts](../apps/vue3/src/router.ts) 引入的自动路由。未匹配的路径回到首页并保留查询参数和锚点。[入口](../apps/vue3/index.html)首绘前读取 `about-theme`，仅接受 `dark` 作为暗色标记。[页面样式](../apps/vue3/src/style/main.css)管理布局、日夜主题和卡片入场，保留 [UnoCSS 配置](../apps/vue3/uno.config.ts)，当前首页不引入生成样式。Vite 构建关闭未使用的 Options API。引入依赖选项式 API 的组件前，先恢复对应编译开关。
- **Vue3 互动区** 在卡片首帧后异步加载[场景](../apps/vue3/src/playground/scene.ts)和对应 CSS。首页管理主题和卸载，场景只在专用容器内创建本地 SVG、按钮和动效，按卡片留白定位。相机和播放器只做视觉反馈。加载失败时保留卡片和备用主题开关。

## 站标与桌面安装

[品牌资源](../packages/assets/brand/)按 html、react、vue3 分目录保存。浏览器使用金眼猫透明 SVG，Apple Touch Icon 和 192、512 像素普通及可裁切 PNG 使用 Hubery Yang 的 B 版纸感贴纸定稿。更换时从 influence-ops 的 `assets/brand` 复制对应原件，保留桌面贴纸的纸纹。构建无需访问其他仓库。

[公共插件](../tooling/pwa/plugin.ts)按应用根目录选择[站点配置](../tooling/pwa/resources.ts)，开发服务器和生产构建使用同一组资源。每站从自身域名的 `/` 独立启动。安装名依次为 Hubery HTML、Hubery React、Hubery Vue。清单、图标和启动图共用带内容哈希的目录，避免旧资源命中一年缓存。改动品牌素材后重启开发服务或重新构建。

构建期用 Sharp 将透明图标按 72 个逻辑像素居中，配贴纸主色底，生成 20 种设备规格的横竖屏启动图。保留原网页入场效果，不增加加载遮罩或 Service Worker。

## 构建、验证与发布

- [公共 Vite 插件](../tooling/vite/homepage.ts)处理标题、资源路径和许可证。React 和 Vue3 的 SVG 转换分别使用各自的框架运行时。每端独立输出 `dist`，运行时无需访问其他站点。
- [工作区脚本](../scripts/workspace/)检查依赖声明。[ESLint](../tooling/eslint/) 和 [TypeScript](../tooling/typescript/) 提供公共配置。[测试工具](../tooling/testing/)负责体积与性能测量，[全仓测试](../tests/)覆盖共享逻辑、发布和跨端集成，各端首页测试位于对应应用的 `tests/`。
- [站点配置](../deploy/)按应用分开，[发布脚本](../scripts/release/activate.py)负责切换和失败恢复。发布前核对[工作流与回滚步骤](DEPLOY.md)。
