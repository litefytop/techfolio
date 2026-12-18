---
name: standardize-agents
description: "搭建并维护项目标准化的 agent 目录（AGENTS.md 开放格式、.agents/skills 技能、.agents/docs 文档与蓝图，基于 agents.md 与 Agent Skills 开放标准），它既是脚手架，也是新建其他 skill 时遵循的规范。用户要初始化、搭建或标准化 agent 目录，检查、审计或规范化 agent 配置，或新增技能时使用。"
---

# standardize-agents

用一套写在明处的标准，审计并搭建项目的 AI agent 配置。分工是：

- `standard.toml` 和 `assets/templates/` 定义标准（数据，不是代码）。
- `scripts/agent_stds.mjs` 查能用文件和文本确定的事实：25 条规则，结果确定、可重复。
- 你查需要读懂项目才能判断的 5 件事（脚本会在输出末尾列出来）。

## 红线与边界

- **不覆盖、不删除用户已有的文件。** `init` 只创建缺失的文件。
- **写文件的操作先确认再执行。** `init`、`new-skill` 是本技能仅有的写入动作：先 `--dry-run` 预览、和用户确认目标目录，再正式运行；用户没有要求时不要主动运行。
- **不执行项目里的命令。** 检查全程只读。
- **密钥只脱敏报告。** 发现疑似密钥时提醒用户轮换——进了仓库历史就收不回来了。
- **不替用户选模式。** 几种写法的取舍讲清楚，由用户决定。

## 先判断要做哪件事

| 用户想要…… | 走哪个流程 |
| --- | --- |
| 检查、审计、体检 agent 配置是否规范 | [检查](#检查) |
| 在新项目或老项目里初始化、搭建、生成 agent 配置 | [脚手架](#脚手架) |
| 给项目新增一个 skill | [新增 skill](#新增-skill) |
| 改标准本身：加减规则、调级别、换模板 | [修改标准](#修改标准) |

目标目录、项目名、规则写在哪这几件事用户没说清楚就问一句，尤其是老项目——脚手架会往里写文件。
## 运行脚本

脚本在本技能目录的 `scripts/` 下，零第三方依赖，需要 Node.js 18 及以上（能运行 `npx` 的环境都有；拿不准就先看 `node -v`）。下文的 `<技能目录>` 指本技能所在目录（加载技能时会给出）。

```bash
node <技能目录>/scripts/agent_stds.mjs check     <项目目录> [--format text|json|markdown] [--select AGENTS,SKILL]
node <技能目录>/scripts/agent_stds.mjs init      <项目目录> [--name 项目名] [--dry-run]
node <技能目录>/scripts/agent_stds.mjs new-skill <名字> <项目目录> --description "做什么、何时用" [--dry-run]
node <技能目录>/scripts/agent_stds.mjs rules     [--format text|json|markdown]
```

`check` 发现错误时退出码为 1，用法或环境问题为 2，其余情况为 0。

## 检查

1. 确定项目根目录。用户没有指定时用当前项目。
2. 运行 `check`。发现很多、输出被折叠时加 `--format json` 看全部。
3. **逐条处理输出末尾的 5 个「需要模型判断」项。** 脚本查不了这些，必须真的去看：
   - J-01 命令是否属实：对照 `package.json`、`Makefile`、`pyproject.toml`、CI 配置。脚本只核对了 `pm run x`、`pm test`、`make x` 这几种写法。`AGENTS.md` 链接到 `README.md` 的地方，打开核对那一节确实存在、内容是最新的。
   - J-02 漏掉的约定：翻 lint / format 配置、CI 工作流、目录结构、近期提交信息，找出有迹可循但 `AGENTS.md` 没写的约定。
   - J-03 skill 能否被触发：只读 `description`，设想用户会怎么提需求，判断模型能否据此在该用的时候调用。
   - J-04 文档是否过时：对照代码看 `.agents/docs/` 讲的东西还在不在。
   - J-05 敏感信息：内网地址、账号、客户信息这类脚本识别不了的。
4. 用用户的语言汇报，按这个顺序：
   - 第一行是结论：通过还是不通过，错误、警告各几条。
   - 错误逐条列出：规则号、文件和行号、怎么修。警告和提示归类概述。
   - 模型判断的结论单独一节，每条写明看了什么得出的。
   - 涉及密钥时不要写出完整的值（脚本的输出已经脱敏，保持这样）。
5. 默认只报告，不改文件。用户要求修再修；修完重新运行 `check`，直到没有错误，并说明改了什么。

检查全程只读。不要为了验证命令去执行构建、测试或安装——有副作用，也没必要。

## 脚手架

给项目搭一套符合标准的 agent 配置。已有的文件一律保留，所以新项目和老项目都适用。

1. **确认两件事**：目标目录；项目显示名（默认取目录名）。规则手写在根目录的 `AGENTS.md`；规则多到想拆时用嵌套 `AGENTS.md` 和 `.agents/docs/` 链接，见 `references/standard.md`。
2. 先 `init --dry-run` 看会创建什么，再正式运行。
3. **填内容。** 这是脚手架里最有价值的一步，不要留着占位符就收工：
   - 先读项目：`README`、`package.json` / `pyproject.toml` / `Makefile`、CI 配置、目录结构、lint 配置、已有文档。
   - 按 `references/writing-guide.md` 的要求，把每个占位符换成项目里真实存在的内容。命令必须是清单里真有的脚本；查不到就写「待确认」，不要编。
   - `README.md` 里已经写清楚的内容（命令、目录结构、测试方法），`AGENTS.md` 里用一句链接指过去，不复制；只写 README 没有的。
   - 老项目里已有零散的旧指令文件（各种 agent 的规则文件、提示词文件）的，先读一遍，把仍然有效的并入新结构；旧文件怎么处理要问用户，不要自行删除。
4. 项目确实需要自己的 skill 时，用 `new-skill` 生成骨架再填（见下节）。不是每个项目都需要。
5. 运行 `check`，确认没有错误、占位符警告已清零。把创建和修改过的文件列给用户。

## 新增 skill

`new-skill <名字>` 会在 `.agents/skills/<名字>/SKILL.md` 放一个骨架。`.agents/skills/` 是各 agent 之间共享技能的约定位置，支持通用协议的 agent 直接从这里加载，不需要运行任何工具。

- 名字用小写字母、数字、连字符，**动词开头**（`write-*` / `check-*` / `optimize-*` 一类），说明它「是做什么的」；名词名（`ui-docs` 这类）不合规，新增时禁止，存量随下次改该技能时一并改名迁移。
- `--description` 一定要给：写清它做什么、用户提到什么时该用，只写核心目标，不堆关键词。模型的技能目录里只有 `name` 和 `description`，它据此决定要不要调用。
- 正文用祈使句按步骤写，按 `references/writing-guide.md` 的「技能正文的七条规矩」：DO 与 DO NOT 分开、红线写在步骤之前、有副作用的操作先经用户确认、技能链保持短、单链执行不做选择题（正文只写一条默认路径，分流只按用户请求或工具结果）。确定性、重复性的工作放进 `scripts/`，细节放进 `references/`，并在正文里写明什么时候用它们；脚本生成的临时文件统一写进项目根的 `temp/<技能名>/`。
- 写完运行 `check --select SKILL`。

## 修改标准

标准是数据：

| 想改什么 | 改哪里 |
| --- | --- |
| 某条规则的轻重，或关掉它 | `standard.toml` 的 `[levels]`（对所有项目生效），或项目根目录的 `standardize-agents.toml`（只对该项目生效） |
| `AGENTS.md` 必须有哪些章节、标题的中英文别名 | `standard.toml` 的 `[[agents_md.sections]]` |
| 需要哪些文档、篇幅上限、扫描时跳过的目录 | `standard.toml` 的 `[docs]`、`[agents_md]`、`[paths]` |
| 脚手架生成的文件长什么样 | `assets/templates/` |
| 新增一条规则 | `scripts/lib/rules.mjs`：在规则目录 `RULES` 里加一项；再到 `scripts/lib/checks.mjs` 写检查函数 |
| 改变某条规则的判断逻辑 | `scripts/lib/checks.mjs` |

改完必须做两件事：

1. 运行 `node <技能目录>/scripts/selftest.mjs`。它验证合规项目零发现、每条规则都能被触发；规则目录和实现脱节时会失败。
2. 重新生成规则清单：`node <技能目录>/scripts/agent_stds.mjs rules --format markdown > <技能目录>/references/rules.md`。脚本输出的是 UTF-8、LF；Windows 上不要用 PowerShell 5 的 `>` 重定向，它会改成 UTF-16 编码。

改规则之前分清它的来路。「依据」来自公开协议或工具行为的（`AGENTS.md` 开放格式、Agent Skills 标准），改之前先核对出处，清单在 `references/standard.md`；其余是这个技能自己的约定，可以随意改。