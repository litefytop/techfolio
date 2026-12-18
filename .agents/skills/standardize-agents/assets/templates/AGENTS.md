# {{project_name}}

> 给 AI 编码 agent 的项目说明（AGENTS.md 开放格式）。只写 agent 高效工作所需的事实。
> README.md 里已经写清楚的内容（命令、目录结构、测试方法），这里用一句链接指过去，不复制；只写 README 没有的。
> 面向人的介绍放 README.md；更详细的背景放 `.agents/docs/`，在这里用链接指过去。

## 项目简介

<<待填写: 一两句话说清这个项目是什么、给谁用、解决什么问题。README 里已有介绍的话，写一句链接即可。>>

- 技术栈：<<待填写: 语言、框架、主要依赖>>
- 架构说明：[.agents/docs/architecture.md](.agents/docs/architecture.md)

## 常用命令

<<待填写: README 里已有命令的话，写一句「命令见 README.md 的某一节」并链接过去，删掉下面的示例行；没有的话，只列真实存在的命令，并写明在哪个目录执行，monorepo 要注明包名。>>

- 安装依赖：<<待填写: 例如 `pnpm install`>>
- 本地开发：<<待填写: 例如 `pnpm dev`>>
- 构建：<<待填写: 例如 `pnpm build`>>
- 测试：<<待填写: 例如 `pnpm test`>>
- 运行单个测试：<<待填写: 例如 `pnpm vitest run path/to/file.test.ts`>>
- 静态检查：<<待填写: 例如 `pnpm lint`、`pnpm typecheck`>>
- 更多操作见 [.agents/docs/development.md](.agents/docs/development.md)

## 代码规范

<<待填写: 只写「看代码不容易看出来」的约定：命名、目录职责、错误处理、日志、依赖引入原则。>>

- <<待填写: 例如：新增第三方依赖前先征询；能用标准库就不引依赖>>
- <<待填写: 例如：所有导出的函数都要有类型注解>>
- 完整约定见 [.agents/docs/conventions.md](.agents/docs/conventions.md)

## 测试

<<待填写: 写清 agent 改完代码后要跑什么、什么算通过。README 里已有测试说明的话，链接过去，只补充 agent 特有的要求。>>

- 改动代码后必须运行：<<待填写: 例如 `pnpm test`>>
- <<待填写: 例如：新逻辑必须带测试；修 bug 先写一个能复现的测试>>

## 目录结构

<<待填写: 只列顶层目录和一句话职责，细节放 .agents/docs/architecture.md。README 里已有目录说明的话，链接过去。>>

- `<<待填写>>` — <<待填写: 一句话职责>>

## 安全与边界

<<待填写: 写明不该碰的文件和不该做的事。>>

- <<待填写: 例如：不要提交 `.env`；不要改动已有的数据库迁移文件；不要执行 `git push`>>
