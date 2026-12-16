# 个人主页验收

## 2026-12-15 · 字符背景组件验收

- 对照 `2045dce`，统一 Ref 命名，惰性初始化计时起点，按配色、速度和平滑选项管理动画生命周期，清理缩放定时器。保留原字符集、颜色插值行为、刷新间隔与双暗角。
- 在独立生产构建中执行 `pnpm lint`、`pnpm exec eslint --max-warnings=0 src/components/LetterGlitch.tsx`、`pnpm build`，均通过。未调整规则。运行 `pnpm test` 通过 9 项，`python3 -B -m unittest discover -s tests -p 'test_*.py'` 通过 11 项。
- Chrome 隔离对照，1000×720（1 倍）和 390×844（模拟 2 倍）各 74 个采样点。固定时间与随机序列，逐次比对绘制记录和 Canvas 图像摘要，含窗口尺寸变化，结果一致。缩放后立即卸载，200ms 后待执行动画帧数在两个视口均由 1 降至 0。另核对正常随机运行时的连续画面，卡片进出及复制反馈期间背景持续绘制。
- `node tests/performance.mjs` 通过。模拟 80ms 响应延迟及 10 Mbps 共享下行，首屏资源 97,547 B，5 次冷启动的姓名与头像绘制中位数均为 320ms。

## 2026-12-15 · React 本地验收

[实施计划](implementation.md)以 Vue3 `f4e3e9d` 为前景参照。原始素材保留在 `artwork/`，只发布 `dist/`。生产变更及公网验收按对应提交的 Deploy 运行记录单独核对。

- 使用 pnpm 11.22.0 冻结安装，通过 `pnpm lint`、`pnpm build`、`pnpm test`。构建含 tsc。LetterGlitch 原有 6 条警告保留，未改变组件及调用参数。
- Chrome 159 生产构建，1440×900、320×568、360×740、390×844、667×375、320 宽双倍字号。含备案共 10 个键盘入口，画布与两层暗角保留，复制不重挂载背景。卸载时清理计时器并忽略未决请求。 3 倍像素密度和触摸由浏览器模拟，未覆盖手机真机。
- 连续画面检查导航、社交按钮、整卡、四层同序进退及快速返回。复制提示从顶边进出，桌面停靠 10px。拒绝、缺失 API、乱序、续时、资源加载失败与减少动态效果均已回归。
- `node tests/performance.mjs` 检查资源和热缓存。三站交替各 5 次冷访问，1440×900，每个响应等待 80ms，共享 10 Mbps，文本 gzip。共 97,514 B，姓名与头像绘制中位数均 312ms。 头像请求一次，12,458 B。另用 `MBPS=4 node tests/performance.mjs` 复测。网络模型只用于本地比较。
- `python3 -B -m unittest discover -s tests -p 'test_*.py'` 通过 11 项隔离检查，含并发、强制中断、内容相同、回切、损坏包、三次轮换与模拟公网不一致。

## 发布与回滚

使用 [工作流](../.github/workflows/deploy.yml) 发布最新 main，构建包归档 7 天。服务器根目录为 `/www/about-me-react-releases`，按 [Nginx 片段](../deploy/homepage.conf) 配置。旧站目录单独保留。首次迁移将旧站放入 a，current 原子切换后只轮换 a、b。校验失败自动回切。

人工回滚前，核对 current、另一目录 tag 及是否有未完成的 .switch-*。确认无发布进行并获得授权后，使用本项目 [发布脚本](../scripts/release.py) 在服务器执行 `python3 -B scripts/release.py /www/about-me-react-releases <另一目录的编号> --rollback`，再次核对公网资源。强制中断留下的现场应先排查，避免覆盖可恢复版本。
