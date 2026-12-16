# 依赖治理

[工作区](../pnpm-workspace.yaml)维护精确版本。多个模块共用的直接依赖走默认 catalog，专属依赖使用 html、react、vue、unocss 命名组。内部包通过 workspace:* 连接。使用方显式声明依赖，根目录统一维护提交工具和公共测试依赖。

升级时在 Catalog 中修改一次，运行 `pnpm install` 后检查锁文件和 peer 关系，再运行 `pnpm run verify`。TypeScript 保持 6.x，Vue 保留原 Vapor 预发布版本。不要用覆盖所有传递依赖的方式统一版本。

pnpm 使用严格 Catalog、单锁文件和 no-downgrade 策略。保留原 semver@6.3.1 例外。vite@8.4.4 在实施时距发布不足一天，限制在这一精确版本，后续复核时在发布时间窗口过去后移除。
