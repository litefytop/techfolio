---
name: standardize-agents
description: "审计并搭建项目的 AI agent 配置：AGENTS.md、.agents/skills、.agents/docs（蓝图住 docs/blueprints/），基于 AGENTS.md 开放格式与 Agent Skills 标准。用户要检查、审计或规范化 agent 配置，初始化项目配置模板，或新增技能时使用。"
---

# standardize-agents

用写明的标准审计并搭建项目 AI agent 配置：`standard.toml` 与 `assets/templates/` 定义标准（数据）；`scripts/agent_stds.mjs` 查 25 条可机械判定的事实（结果确定、可重复）；你查 5 件需读懂项目才能判断的事（脚本输出末尾列出）。

## 红线与边界

- **不覆盖、不删除用户已有文件**：`init` 只创建缺失文件。
- **写文件先确认再执行**：`init`、`new-skill` 是仅有的写入动作——先 `--dry-run` 预览、与用户确认目标目录，再正式运行；用户没要求不主动运行。
- **不执行项目里的命令**：检查全程只读。
- **密钥只脱敏报告**：发现疑似密钥提醒用户轮换。
- **不替用户选模式**：几种写法取舍讲清，由用户决定。
- 目标目录、项目名、规则写在哪没说清就问一句，尤其老项目。

## 选流程

- 检查 / 审计 agent 配置 →「检查」
- 新老项目初始化、搭建 agent 配置 →「脚手架」
- 给项目新增 skill →「新增 skill」
- 改标准：加减规则、调级别、换模板 →「修改标准」

## 运行脚本

脚本在 `<技能目录>/scripts/`，零第三方依赖，Node.js 18+：

```bash
node <技能目录>/scripts/agent_stds.mjs check     <项目目录> [--format text|json|markdown] [--select AGENTS,SKILL]
node <技能目录>/scripts/agent_stds.mjs init      <项目目录> [--name 项目名] [--dry-run]
node <技能目录>/scripts/agent_stds.mjs new-skill <名字> <项目目录> --description "做什么、何时用" [--dry-run]
node <技能目录>/scripts/agent_stds.mjs rules     [--format text|json|markdown]
```

`check` 发现错误退出码 1，用法 / 环境问题 2，其余 0。

## 检查

1. 定项目根：未指定用当前项目。
2. 跑 `check`；输出被折叠时加 `--format json` 看全部。
3. **逐条处理输出末尾的 5 个「需要模型判断」项**（必须真的去看）：
   - J-01 命令属实：对照 `package.json`、`Makefile`、`pyproject.toml`、CI；脚本只核 `pm run x`、`pm test`、`make x`；`AGENTS.md` 链到 `README.md` 的打开核对章节存在且最新。
   - J-02 漏掉的约定：翻 lint / format 配置、CI、目录结构、近期提交，找有迹可循但 `AGENTS.md` 没写的。
   - J-03 skill 能否被触发：只读 `description`，设想用户怎么提需求，判断能否在该用时调用。
   - J-04 文档是否过时：对照代码看 `.agents/docs/` 讲的是否还在。
   - J-05 敏感信息：内网地址、账号、客户信息这类脚本识别不了的。
4. 用用户语言汇报：第一行结论（通过 / 不通过，错误、警告各几条）→ 错误逐条（规则号、文件行号、怎么修）→ 警告与提示归类概述 → 模型判断单列一节（每条写看了什么得出）→ 密钥不写完整值。
5. 默认只报告不改文件；用户要求再修，修完重跑 `check` 到无错误并说明改动。

不要为验证命令执行构建、测试或安装。

## 脚手架

已有文件一律保留，新老项目都适用。

1. 确认目标目录与项目显示名（默认取目录名）。规则手写根 `AGENTS.md`；想拆时用嵌套 `AGENTS.md` 与 `.agents/docs/` 链接（见 `references/standard.md`）。
2. 先 `init --dry-run` 看会创建什么，再正式运行。
3. **填内容**（最有价值的一步，不留占位符）：
   - 先读项目：`README`、`package.json` / `pyproject.toml` / `Makefile`、CI、目录结构、lint 配置、已有文档。
   - 按 `references/writing-guide.md` 把每个占位符换成真实内容；命令必须是清单里真有的脚本，查不到写「待确认」，不编。
   - `README.md` 已写清的（命令、目录结构、测试方法）用一句链接指过去，只写 README 没有的。
   - 老项目已有零散旧指令文件：先读，把仍有效的并入新结构；旧文件怎么处理问用户，不自行删除。
4. 确实需要项目自己的 skill 时，用 `new-skill` 生成骨架再填。
5. 跑 `check`，确认无错误、占位符警告清零，列出创建与修改的文件。

## 新增 skill

`new-skill <名字>` 在 `.agents/skills/<名字>/SKILL.md` 放骨架（跨 agent 共享约定位置，通用协议 agent 直接加载）。

- 名字小写字母、数字、连字符，**动词开头**（`write-*` / `check-*` / `optimize-*`），说明「做什么」；名词名不合规，新增禁止，存量随下次修改迁移。技能内的 `references/` 文件反过来用名词命名（如 `operable.md`、`demo-conventions.md`），技能名与参考名不混用。
- `--description` 必给：做什么 + 用户提到什么时该用，只写核心目标，不堆关键词（技能目录里只有 name 与 description）。
- 正文祈使句按步骤写，遵守 `references/writing-guide.md`「技能正文的七条规矩」：DO 与 DO NOT 分开、红线前置、有副作用操作先确认、技能链短、单链执行不做选择题；确定性重复工作进 `scripts/`，细节进 `references/` 并在正文写明何时用；脚本临时文件写 `temp/<技能名>/`。
- 写完跑 `check --select SKILL`。

## 修改标准

标准是数据：

- 规则轻重或关闭 → `standard.toml` 的 `[levels]`，或项目根 `standardize-agents.toml`（只写 `[levels]`）
- `AGENTS.md` 章节与中英文别名 → `standard.toml` 的 `[[agents_md.sections]]`
- 文档清单、篇幅上限、跳过目录 → `standard.toml` 的 `[docs]`、`[agents_md]`、`[paths]`
- 脚手架文件长相 → `assets/templates/`
- 新增规则 → `scripts/lib/rules.mjs` 的 `RULES` + `scripts/lib/checks.mjs` 的检查函数
- 改判断逻辑 → `scripts/lib/checks.mjs`

改完必做：① 跑 `node <技能目录>/scripts/selftest.mjs`（合规项目零发现、每条规则可触发、规则目录与实现一致）；② 重新生成规则清单 `node <技能目录>/scripts/agent_stds.mjs rules --format markdown > <技能目录>/references/rules.md`（UTF-8、LF，Windows 不用 PowerShell 5 的 `>`）。

改规则前分清来路：「依据」来自公开协议的先核对 `references/standard.md` 的出处清单；其余是本技能自己的约定。