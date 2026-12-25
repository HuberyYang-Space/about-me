# about-me 协作指南

## 项目上下文

- 本仓库的 HTML、Vue3、React 三站是 HuberyYang Studio 的个人身份入口和品牌资产。今后所有协作均纳入工作室管理。开工先核对本项目规则，再经本机全局接续索引的 `influence-ops` 项核对总部现行要求、任务归属和授权。
- 日常局部工作在本工程完成并验证。需登记或跨项目交接时，按总部规范查重、确认责任和验收条件，回报必要的脱敏结果。工作室归属不扩大数据访问、发布或对外承诺权限。
- 首次接手查阅[工程索引](.docs/README.md)。
- 续做任务查看[进度记录](.docs/PROGRESS.md)，核对当前状态和待办事项。
- 开发环境、命令及依赖管理参见[开发指南](.docs/DEVELOPMENT.md)。

## 工程约定

- 使用 pnpm workspace 管理三个应用，依赖版本统一由
  pnpm-workspace.yaml 的 Catalog 维护。
- HTML、React、Vue3 保持独立技术栈、独立构建及独立部署。
- 个人资料、公共资源和共享样式分别维护在
  packages/profile、packages/assets 和 packages/styles。
- 修改公共包或公共工具时，核对三个应用的实际影响。
- 保持 HTML 无脚本访问能力、React 字符动画背景及
  Vue3 Vapor 互操作能力。相关实现参见[应用架构](.docs/ARCHITECTURE.md)。

## 验证与发布

- 单应用修改在对应应用目录执行 pnpm run verify。
- 涉及公共包、跨应用改动或工程配置时，在根目录执行
  pnpm run verify。
- 涉及首屏性能、头像加载及交互动效时，按[验收标准](.docs/TESTING.md)
  验证。
- 将重要变更、验收结果和未完成事项更新至[工程进度](.docs/PROGRESS.md)。
- 推送 main 可能触发生产部署，操作前核对[发布流程](.docs/DEPLOY.md)。
