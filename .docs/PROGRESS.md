# 工程进度

## 当前状态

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
