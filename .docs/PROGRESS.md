# 工程进度

## 当前状态

2026-12-25 创始人确认，HTML、Vue3、React 三版主页共同承担 HuberyYang Studio 的个人身份展示，是工作室的品牌资产。自本次确认起，三站所有协作均纳入工作室管理。任务归属与授权按总部现行登记核对，工程实现、测试和发布记录仍由本仓库维护。

已核对总部接续入口和项目登记。用 `codex exec --ephemeral --sandbox read-only --json` 在仓库根目录启动新会话，未调用工具即逐字复述[项目上下文](../AGENTS.md#项目上下文)新增的两条规则。

2026-12-25 三版主页共用的 [Flex 演示](https://flex.huberyyang.site/) 已改用工作室域名。共享资料测试先对旧地址失败，再通过。Node.js 24.13.0、pnpm 11.22.0 下 `pnpm run verify` 通过 83 项 Node 测试、35 项 Python 测试和三端性能预算。

2026-12-24 三站采用各自的金眼猫站标与桌面图标，配置及维护入口见[站标与桌面安装](ARCHITECTURE.md#站标与桌面安装)。本机 Node.js 24.13.0、pnpm 11.22.0、Chrome 159 执行 `pnpm run verify`，83 项 Node 测试、35 项 Python 测试及性能预算通过。按 HTML、React、Vue3 顺序，网页资源为 39,796、94,455、93,729 B。

- 三站共 18 份素材与定稿逐字节一致，120 张启动图尺寸匹配。Chrome 临时独立配置的 `Page.getAppManifest` 与 `Page.getInstallabilityErrors` 均无错误。模拟 390×844、3 倍像素比访问，浏览器可读取 192 像素图标，未请求启动图。实际安装、iOS 冷启动及线上视觉由站点所有者验收。
- 初次回归 React 头像扫描等待 `.reading h1 path[fill]` 超时。单独复测 10 次有 1 次超时，完整回归复测通过。React 脚本和样式的构建哈希与换标前一致，未改动动画或放宽断言，偶发原因未确定。
- 独立评审发现部署前未校验只由 Manifest 引用的图标。已补齐检查，漏传、空文件、越界引用三种场景均经失败再通过验证。

## 2026-12-21 结项

2026-12-21 暂时结项。三个站点共同的上线版本为 [`df336a0`](https://github.com/HuberyYang-Space/about-me/commit/df336a0a2f616662e5734a91cd2deb9a06d7e2b3)。[dev CI](https://github.com/HuberyYang-Space/about-me/actions/runs/50798258414) 和 [main 全量部署](https://github.com/HuberyYang-Space/about-me/actions/runs/50798848595) 均通过，站点所有者已确认[三个生产站点](../README.md)的线上效果。

## 结项后维护

2026-12-23 三站卡片统一使用博客头像。用 `cwebp -resize 256 256 -q 82 artwork/avatar.png -o packages/assets/src/avatar.webp` 从 1024×1024 源图直接生成 10,612 B 的 WebP。保留完整构图，由各站原有样式裁切。

本机 Chrome 159 执行根目录 `pnpm run verify`，78 项 Node、34 项 Python 测试及资源预算通过。HTML、Vue3、React 五次冷访头像绘制中位数分别为 244、312、328ms，每次请求一次，热缓存传输 0 B。另用 Playwright 在 1440×900 和 390×844 模拟视口检查三站头像，圆形裁切保留人物和小狗的面部。此次仅做本地验收。

## 结项验收

本机 Node.js 24.13.0、pnpm 11.22.0、Chrome 159。根目录 `pnpm run verify` 通过，含 78 项 Node 测试和 34 项 Python 测试。按[验收标准](TESTING.md)测五次冷访问，首次内容绘制和头像均取中位数。后两列是 `node tooling/testing/runtime.mjs` 首轮横扫按钮的结果，分别列出常速和 CPU 四倍降速的数据。

| 站点  | 完整资源 |   FCP / 头像 |     帧间隔 P95 |    指针响应 P95 |
| ----- | -------: | -----------: | -------------: | --------------: |
| HTML  | 42,396 B | 244 / 244 ms | 16.8 / 16.8 ms |  34.4 / 37.3 ms |
| Vue3  | 96,489 B | 320 / 320 ms | 16.8 / 16.8 ms |  35.6 / 46.6 ms |
| React | 96,279 B | 344 / 344 ms | 16.8 / 50.0 ms | 46.1 / 101.8 ms |

- React 四倍降速横扫首次超过 34ms 帧间隔和 100ms 响应目标，出现两次长任务。相同构建单独执行 `node tooling/testing/runtime.mjs react` 三次，帧间隔 P95 分别为 33.4、33.4、33.3ms，响应 P95 为 55.1、55.7、58.9ms，均无长任务。原因未确认，下次修改动效时复查。
- 本地窄屏和触控使用浏览器模拟，未单独做手机真机验收。开发期曾有一次 React 头像扫描测试等待姓名扰动超时，单独复测 10 次和后续全仓验证均未复现，原因未确认。

## 历史记录

- [三站重构与历次验收](https://github.com/HuberyYang-Space/about-me/blob/df336a0a2f616662e5734a91cd2deb9a06d7e2b3/.docs/PROGRESS.md)保留合仓前各站文档、合仓迁移、发布演练及历次性能对照的入口。
- [已完成的实施计划](https://github.com/HuberyYang-Space/about-me/tree/df336a0a2f616662e5734a91cd2deb9a06d7e2b3/.docs/plans)保留 Vue3 互动主页、HTML 弹力桌面、三站导航与复制提示的定稿依据。当前行为以[应用架构](ARCHITECTURE.md)和[验收标准](TESTING.md)为准。
