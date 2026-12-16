# Vue3 应用

在根目录安装依赖，在应用目录执行 `pnpm run dev`、`pnpm run lint`、`pnpm run build` 和 `pnpm run test`。参见[统一指令](../../../.docs/COMMANDS.md)。

首页 [index.vue](../src/pages/index.vue) 使用 Vapor，导航由普通 Vue 组件渲染。修改路由时检查 [Vite 插件](../vite.config.ts) 和 [router.ts](../src/router.ts)。页面布局见 [main.css](../src/style/main.css) 及 [UnoCSS](../uno.config.ts)，共享资料与样式见[应用边界](../../../.docs/ARCHITECTURE.md)。发布见[统一部署说明](../../../.docs/DEPLOY.md)。
