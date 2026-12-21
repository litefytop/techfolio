# 标准说明

讲清三件事：合规项目长什么样、每条要求的依据、哪些是本技能自己的约定。逐条规则见 `rules.md`（脚本生成）。

## 一句话

项目用三部分让 AI 编码 agent 高效工作，均遵循公开通用协议：

- 指令 `AGENTS.md`（[AGENTS.md 开放格式](https://agents.md)）：项目是什么、怎么构建测试、有哪些约定；每次会话进上下文，要短
- 技能 `.agents/skills/<名字>/SKILL.md`（[Agent Skills 标准](https://agentskills.io/specification)）：项目特有、按需加载的流程
- 局部规则与下限 `.agents/skills/<名字>/references/`：域规则、下限与契约，随技能按需加载；全局纪律留 `AGENTS.md`
- 细节 `.agents/docs/`：架构、开发指南、约定，从 `AGENTS.md` 链接过去

## 通用协议管什么、不管什么

- **AGENTS.md**：仓库根普通 Markdown，无必填字段；Codex、Cursor、Gemini CLI、GitHub Copilot、VS Code 等 30 多种 agent 直接读。大仓库可在子目录再放，离被编辑文件最近的优先；由 Agentic AI Foundation（Linux Foundation）维护。
- **Agent Skills**：技能目录里 `SKILL.md` 必需，开头 YAML 必须有 `name` 与 `description`；`scripts/`、`references/`、`assets/` 可选；标准不规定目录位置。
- **`.agents/skills/`**：跨 agent 共享约定位置——`<项目>/.agents/skills/` 项目级，`~/.agents/skills/` 个人级。
- **无通用协议部分**：MCP 配置、hooks、权限各家自用；本标准不查，只查 `.agents/mcp.json` 的密钥与个人路径。

## 合规项目结构

```
my-project/
├── AGENTS.md                      手写，唯一指令源，链接到 README.md 与 docs/ 细节
├── README.md                      给人看的说明（脚手架不创建也不改）
├── .agents/skills/
│   └── <名字>/SKILL.md            项目技能（按需）
│       └── references/            该域规则、下限与契约
├── .agents/docs/                  项目文档、契约与蓝图（不放规则），带 README.md 索引
└── docs/
    ├── README.md                  索引，其它文档都要能点到
    ├── blueprints/                开工前蓝图（可选）
    ├── architecture.md            系统结构、关键模块、技术选型
    ├── development.md             环境、构建、测试、调试、发布
    └── conventions.md             代码风格、分支与提交、评审
```

## 技能放在哪

- 项目级 `<项目>/.agents/skills/<名字>/`：在本项目里打开任何支持通用协议的 agent 生效
- 个人级 `~/.agents/skills/<名字>/`：本机任何项目生效
- 技能目录可以是指向别处的链接（Codex 会跟随）；正本只留一份，其它位置放链接（Windows 用目录联接 junction，无需管理员）。检查器跟随链接：指向同一目录的多个位置只算一个 skill。

## 规则太多怎么办

`AGENTS.md` 是单文件，官方扩展机制够用：

- 拆到 `.agents/docs/` 再链接：`AGENTS.md` ≤ 200 行，细节写进 `.agents/docs/`，一句链接指过去。
- 嵌套 `AGENTS.md`：大仓库子目录再放一份，最近的优先，适合 monorepo 各子包约定不同的场景。

规则分发工具（把一份规则生成各 agent 私有配置）不在本标准范围。

## 各部分要求

### AGENTS.md

- 普通 Markdown；官方建议覆盖项目简介、构建与测试命令、代码风格、测试说明、安全事项；本标准要求六章节：项目简介、常用命令、代码规范、测试（必需），目录结构、安全与边界（建议）；标题中英文都行，按别名匹配。
- ≤ 200 行；细节写进 `.agents/docs/` 再链接。
- 命令必须是项目真实存在的脚本或 make 目标（agents.md：列出的命令 agent 会直接执行）。
- 提到的文件与链接必须存在。
- 与 `README.md` 分工：README 已写清的用一句链接指过去，不复制；只写 README 没有的。

### Skills

- 文件名精确 `SKILL.md`（区分大小写文件系统上 `skill.md` 不识别）
- frontmatter 必须有 `name` 与 `description`（标准仅有的两个必填字段；缺 description 会被跳过）
- `name`：小写字母、数字、连字符，≤ 64 字符，不以连字符开头 / 结尾，无连续连字符，等于目录名
- `description`：≤ 1024 字符
- 顶层字段仅 `name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`；`metadata` 值为字符串
- `compatibility`：≤ 500 字符
- 正文非空、≤ 500 行；随附的 `references/`、`scripts/`、`assets/` 文件要在正文中被引用（启动时只加载 name 与 description，正文调用时才整读）

### docs

本技能约定：`.agents/docs/` 下有一个索引与三份建议文档，每份都从索引沿链接可达。

## 依据与出处

- [agents.md](https://agents.md)（2026-12-13 读）：开放格式定义、无必填字段、建议覆盖内容、嵌套规则、列出的命令会执行
- [Agent Skills 标准](https://agentskills.io/specification) 与[客户端实现指南](https://agentskills.io/client-implementation/adding-skills-support)（2026-12-13 读）：字段约束、500 行建议、`.agents/skills/` 共享约定位置
- [Codex Skills 文档](https://developers.openai.com/codex/skills/)（2026-12-13 读）：项目 / 个人加载位置、跟随符号链接
- skills CLI（npm `skills` 1.10.1）：各 agent 的 skills 目录一览
- Agent Skills 参考实现 skills-ref 0.1.5：约束最初出处
- Anthropic skill-creator（2026-12-13 读）：字段含义、`scripts/` / `references/` / `assets/` 分工、500 行建议

## 公开协议 vs 本技能约定

**公开协议（改动前核对出处）**：`AGENTS.md` 格式与位置；skill 全部约束。

**本技能约定（可改）**：三部分划分与 `.agents/docs/` 文档清单；`AGENTS.md` 手写不走分发工具；不复制 README 只留链接；六章节、别名、200 行上限；规则默认级别、占位符写法、规则编号；命令检查只覆盖高置信写法；密钥与个人路径识别模式；skill 默认放 `.agents/skills/`；`description` ≥ 20 字符；蓝图放 `.agents/docs/blueprints/<域>/<模块名>.md`（域 = 源文件父文件夹名，文件名与目标代码文件同名），开工前写、不随实现漂移；技能临时产物写 `temp/<技能名>/`（整体进 `.gitignore`），脚本本体放技能 `scripts/`；技能正文规矩（description 只写核心目标、DO / DO NOT 分开且红线前置、有副作用先确认禁止自动触发、技能链短、变更类技能必须有 DO 与 DO NOT）。

## 已知边界

- `AGENTS-09` 需 `agents.md` 与 `AGENTS.md` 并存，Windows 不分大小写造不出，自测跳过。
- gitignore 匹配是简化版（锚定、目录前缀、`*` 通配、取反）。
- frontmatter 解析只覆盖常见写法（扁平键值、引号、块标量、行内列表、一层嵌套）；解析不了报 SKILL-03。
- 命令检查只看三种写法：`npm|pnpm|yarn|bun run x`、`npm|pnpm test`、`make x`；`pnpm vite` 这类交给模型。
- 只查文件引用，不查目录引用（`dist/` 常不在仓库）。
- 只查通用协议文件：skills 只在 `.agents/skills/` 发现、不扫子包；各家私有配置（MCP、hooks、权限）不查。
- 目录链接：发现 skill 时跟随所有指向目录的链接（成环不卡）；扫描项目文件只跟指向项目内部的链接；失效链接跳过不报告；符号链接分支仅非 Windows。
- Node.js 18+，零第三方依赖；内置 TOML 解析器覆盖常用写法，报错文字与官方不同。