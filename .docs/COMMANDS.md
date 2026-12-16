# 命令表

根目录 `pnpm help` 可能命中包管理器内置帮助。使用 `pnpm run help` 查看项目完整指令。下列命令用 `pnpm run` 调用，单站后缀可替换为 html、react、vue3。

| 任务           | 根目录               | 单站示例                       | 应用目录             |
| -------------- | -------------------- | ------------------------------ | -------------------- |
| 开发           | dev                  | dev:html                       | dev                  |
| 构建与预览     | build、preview       | build:react、preview:react     | build、preview       |
| 规则与修复     | lint、lint:fix       | lint:vue3、lint:fix:vue3       | lint、lint:fix       |
| 排版与只读检查 | format、format:check | format:html、format:check:html | format、format:check |
| 类型           | typecheck            | typecheck:react                | typecheck            |
| 静态综合检查   | check                | check:vue3                     | check                |
| 构建及测试     | test                 | test:html                      | test                 |
| 已构建产物冒烟 | test:smoke           | test:smoke:html                | test:smoke           |
| 性能           | test:perf            | test:perf:react                | test:perf            |
| 综合验收       | verify               | verify:vue3                    | verify               |
| 清理生成目录   | clean                | clean:html                     | clean                |
| 发布           | deploy、deploy:all   | deploy:react                   | deploy               |
| 线上验收       | deploy:verify        | deploy:verify:html             | deploy:verify        |
| 回滚           | 仅单站               | rollback:react 28-1            | rollback 28-1        |

- 增量用 build:affected、test:affected、verify:affected。本地默认比较 origin/main 和工作区，包含未跟踪文件，可指定 BASE_SHA。缺失基线时按全量处理。
- 公共包用 lint:packages、typecheck:packages、test:packages。test:integration 对三个已构建站点运行。test:deploy 只用本地临时目录。
- deps:check、deps:outdated 检查版本规范和上游更新。cz 用于交互式提交。commitlint 接受提交说明文件路径。
- deploy:plan 预估本地影响范围，deploy:status 查看最近 Actions 记录。发布和回滚均通过 GitHub CLI 调用远端 main，详见[发布流程](DEPLOY.md)。
