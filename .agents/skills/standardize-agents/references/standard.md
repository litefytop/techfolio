# 标准说明

这个文件讲清楚三件事：一个合规的项目长什么样、每条要求的依据是什么、哪些是这个技能自己的约定。
规则逐条的清单见 `rules.md`（由脚本生成）。

## 一句话

一个项目用三个部分让 AI 编码 agent 高效工作。三个部分都遵循公开的通用协议，不依赖某一家软件：

| 部分 | 位置 | 遵循的协议 | 作用 |
| --- | --- | --- | --- |
| 指令 | `AGENTS.md` | [AGENTS.md 开放格式](https://agents.md) | 告诉 agent 项目是什么、怎么构建测试、有哪些约定。每次会话都进上下文，所以要短 |
| 技能 | `.agents/skills/<名字>/SKILL.md` | [Agent Skills 标准](https://agentskills.io/specification) | 项目特有的、按需加载的流程 |
| 局部规则与下限 | `.agents/skills/<名字>/references/` | Markdown（本技能自己的约定） | 域规则、下限与契约，随技能按需加载；全局纪律留在 `AGENTS.md` |
| 细节 | `.agents/docs/` | Markdown | 架构、开发指南、约定。从 `AGENTS.md` 接接过去 |

## 通用协议管什么、不管什么

- **AGENTS.md** 是放在仓库根目录的普通 Markdown，没有必填字段。Codex、Cursor、Gemini CLI、GitHub Copilot、VS Code 等 30 多种 agent 直接读它。大仓库可以在子目录再放一份，离被编辑文件最近的那个优先。它由 Agentic AI Foundation（Linux Foundation 旗下）维护。
- **Agent Skills** 规定一个技能目录里放什么：`SKILL.md` 必需，开头的 YAML 必须有 `name` 和 `description`；`scripts/`、`references/`、`assets/` 可选。标准不规定目录放在哪。
- **`.agents/skills/`** 是各 agent 之间共享技能的约定位置：`<项目>/.agents/skills/` 是项目级，`~/.agents/skills/` 是个人级。标准文档把它称为「被广泛采用的跨客户端共享约定」。
- **没有通用协议的部分**：MCP 配置、hooks、权限，各家用自己的文件。本标准不检查它们，只有 `.agents/mcp.json` 会查密钥和个人路径。

## 一个合规的项目长什么样

```
my-project/
├── AGENTS.md                      手写。唯一的指令源，接接到 README.md 和 docs/ 里的细节
├── README.md                      给人看的项目说明（脚手架不创建也不改它）
├── .agents/skills/
│   └── <名字>/SKILL.md            项目技能（按需，不是每个项目都要）
│       └── references/            该域的规则、下限与契约（随技能加载）
├── .agents/docs/                  项目文档、契约与蓝图（不放规则），带 README.md 索引
└── docs/
    ├── README.md                  索引，其它文档都要能从这里点到
    ├── blueprints/                模块开工前的蓝图（可选，见下文「本技能自己的约定」）
    ├── architecture.md            系统结构、关键模块、技术选型
    ├── development.md             环境、构建、测试、调试、发布
    └── conventions.md             代码风格、分支与提交、评审
```

## 技能放在哪

| 范围 | 位置 | 什么时候生效 |
| --- | --- | --- |
| 项目级 | `<项目>/.agents/skills/<名字>/` | 在这个项目里打开任何支持通用协议的 agent |
| 个人级 | `~/.agents/skills/<名字>/` | 在这台机器的任何项目里 |

技能目录可以是指向别处的接接（Codex 的文档写明会跟随）。所以正本只留一份，其它位置放接接，不会出现两份各自漂移的副本；Windows 上用目录联接（junction），不需要管理员权限。检查器也跟随接接：指向同一个目录的多个位置只算一个 skill。

## 规则太多怎么办

`AGENTS.md` 是单文件，官方给的两个扩展机制就够用：

- **拆到 `.agents/docs/` 再接接**：`AGENTS.md` 控制在 200 行以内，细节写进 `.agents/docs/`，用一句接接指过去。
- **嵌套 `AGENTS.md`**：大仓库在子目录再放一份，agent 自动读离被编辑文件最近的那个，最近的优先。适合 monorepo 里各子包约定不同的场景。

规则分发工具（把一份规则生成各 agent 的私有配置文件）不在本标准范围内：只用原生支持 `AGENTS.md` 的工具时，没有任何 agent 需要分发。

## 各部分的要求

### AGENTS.md

- 普通 Markdown，开放格式没有必填字段。agents.md 官方建议覆盖：项目简介、构建与测试命令、代码风格、测试说明、安全事项。本标准要求六个章节：项目简介、常用命令、代码规范、测试（必需），目录结构、安全与边界（建议）。标题中英文都行，按别名匹配。
- 200 行以内。它每次会话都进上下文，细节写进 `.agents/docs/` 再接接过来。
- 命令必须是项目里真实存在的脚本或 make 目标。agents.md 官方说明：列出的命令 agent 会直接执行。
- 提到的文件和接接必须存在。
- 和 `README.md` 分工：README 里已经写清楚的内容（命令、目录结构、测试方法）用一句接接指过去，不复制；只写 README 没有的。两处各写一遍，改了一处忘了另一处，agent 就会照着过时的那一份干活。

### Skills

| 要求 | 来源 |
| --- | --- |
| 文件名是精确的 `SKILL.md` | 标准；在区分大小写的文件系统上，`skill.md` 不会被识别 |
| frontmatter 必须有 `name` 和 `description` | 标准仅有的两个必填字段；按客户端实现指南，缺了 description 的 skill 会被跳过 |
| `name`：小写字母、数字、连字符，不超过 64 个字符，不能用连字符开头或结尾，没有连续连字符，等于目录名 | 标准 |
| `description`：不超过 1024 个字符 | 标准上限 |
| 顶层字段只有 name、description、license、compatibility、metadata、allowed-tools；`metadata` 的值是字符串 | 标准 |
| `compatibility`：不超过 500 个字符 | 标准 |
| 正文非空，500 行以内；随附的 `references/`、`scripts/`、`assets/` 文件要在正文里被引用 | 标准的写法指引：启动时只加载 name 和 description，正文在被调用时才整个读入 |

skill 放在 `.agents/skills/`，见上文「技能放在哪」。

### docs

本标准自己的约定：`.agents/docs/` 下有一个索引和三份建议文档，每份文档都要能从索引沿着接接到达。

## 依据与出处

| 来源 | 版本 | 用到了什么 | 怎么核实的 |
| --- | --- | --- | --- |
| [agents.md](https://agents.md) | 2026-12-13 读取 | 开放格式的定义、没有必填字段、建议覆盖的内容、嵌套 `AGENTS.md` 的规则、列出的命令会被执行 | 读官网原文 |
| [Agent Skills 标准](https://agentskills.io/specification) 与[客户端实现指南](https://agentskills.io/client-implementation/adding-skills-support) | 2026-12-13 读取 | `name`、`description`、`compatibility`、`metadata`、`allowed-tools` 的约束，500 行的建议；`.agents/skills/` 是跨客户端共享技能的约定位置，标准不规定目录位置 | 读官网原文 |
| [Codex 的 Skills 文档](https://developers.openai.com/codex/skills/) | 2026-12-13 读取 | `.agents/skills`（项目）和 `~/.agents/skills`（个人）的加载位置；跟随技能目录的符号接接 | 读官网原文 |
| skills CLI（npm 包 `skills`，vercel-labs） | 1.10.1 | 各 agent 的 skills 目录一览，用来核对 `.agents/skills/` 的约定 | 读发布包里的 `docs/agents.md` |
| Agent Skills 标准的参考实现 skills-ref | 0.1.5（npm） | 约束最初的出处 | 读发布包里的 `validator.js` |
| Anthropic 的 skill-creator（anthropics/skills 仓库） | 2026-12-13 | 字段含义、`scripts/`、`references/`、`assets/` 的分工、500 行的建议 | 读仓库 |

Agent Skills 标准的约束最初取自参考实现 skills-ref。2026-12-13 读到了官网的规范原文，逐项对照，与 `standard.toml` 的 `[skills]` 一致。

## 哪些是公开协议，哪些是本技能的约定

**来自公开协议或工具行为**（改动前先核对出处）：`AGENTS.md` 的格式与位置；skill 的全部约束。

**本技能自己的约定**（可以随意改）：

- 三个部分的划分，以及 `.agents/docs/` 里放哪几份文档。
- `AGENTS.md` 手写，不经过规则分发工具。
- `AGENTS.md` 不复制 `README.md` 里已有的内容，只留接接。
- `AGENTS.md` 的六个章节、别名、200 行上限。
- 每条规则的默认级别、占位符的写法、规则的编号。
- 命令检查只覆盖高置信度的写法；密钥和个人路径的识别模式。
- skill 默认放在 `.agents/skills/`。
- `description` 不少于 20 个字符。
- 蓝图放 `.agents/docs/blueprints/<域>/<模块名>.md`（域 = 源文件父文件夹名，文件名与目标代码文件同名）：开工前写，用来控制进程；不随实现漂移，复盘写进 .agents/docs/ 常规文档。
- 技能脚本生成的临时产物统一写进项目根 `temp/<技能名>/`，`temp/` 整体进 `.gitignore`；脚本本体放技能目录的 `scripts/`，不放项目根。
- 技能正文的书写规矩：description 只写核心目标；DO 与 DO NOT 分开写、红线前置；有副作用的技能先确认再执行、禁止自动触发；技能接保持短；变更类技能必须同时有 DO 和 DO NOT。

## 已知边界

- **`AGENTS-09` 未经测试。** 它需要 `agents.md` 与 `AGENTS.md` 并存，在不区分大小写的文件系统（Windows）上造不出来，自测会跳过它。
- **gitignore 匹配是简化版。** 支持锚定、目录前缀、`*` 通配和取反，不是完整的 gitignore 语义。
- **frontmatter 解析只覆盖常用的写法。** 扁平的键值、引号、块标量、行内列表、一层嵌套。解析不了的行会报在 SKILL-03 下。
- **命令检查只看三种写法：** `npm|pnpm|yarn|bun run x`、`npm|pnpm test`、`make x`。`pnpm vite` 这种可能是直接跑 `node_modules/.bin` 里的命令，仅凭 `package.json` 判断不了，交给模型。
- **只查文件引用，不查目录引用。** `dist/` 这类目录常常不在仓库里。
- **Ruler 相关规则已移除。** 本标准只服务于原生读 `AGENTS.md` 的工具；`.ruler/` 不在检查范围内（扫描时跳过）。
- **只检查通用协议的文件。** skills 只在 `.agents/skills/` 里发现，不扫子包；各家 agent 自己的配置文件（MCP、hooks、权限）不在检查范围内。
- **目录接接：** 发现 skill 时跟随所有指向目录的接接，接接成环不会卡住；扫描项目文件（找 `AGENTS.md`、`.agents/docs/`）时只跟随指向项目内部的接接，不会走到项目外面。指向不存在位置的失效接接会被跳过，不报告（agent 也加载不到它）。符号接接分支只在非 Windows 系统上生效，Windows 上是目录联接。
- 需要 Node.js 18 及以上，零第三方依赖。TOML 解析器是内置的，覆盖 TOML 1.0 的常用写法，解析不了时的报错文字和官方实现不同。
