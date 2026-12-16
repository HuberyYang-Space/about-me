# 应用边界

- [资料](../packages/profile/src/index.ts)是姓名、介绍、联系方式、社交和版本链接的统一来源。内容会随构建公开，不要填写私密资料。
- [资源包](../packages/assets/)包含唯一一份 WebP 头像、字体、站点图标、SVG 和字体许可证。原始设计素材单独保存在 [artwork](../artwork/)，不会跟随应用发布。
- [样式](../packages/styles/src/index.css)统一卡片、导航间距、动效、复制反馈和字体。各端保留自己的背景、页面布局和导航主题。
- [HTML 构建](../apps/html/vite.config.ts)注入已转义的文案、联系方式和内联 SVG。浏览器直出内容，无脚本仍可用六个链接。
- [React](../apps/react/src/App.tsx)保持独立状态和画布生命周期，保留备案页脚。[Vue](../apps/vue3/src/main.ts)保持文件路由、Vapor 互操作和 UnoCSS。两端 SVG 转换使用应用本身的框架运行时。
- [公共 HTML 插件](../tooling/vite/homepage.ts)处理标题、构建资源路径和许可证。每个应用独立输出 dist，不需要运行时访问其他站点。
