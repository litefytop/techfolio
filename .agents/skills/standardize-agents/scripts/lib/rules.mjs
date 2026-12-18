/** 规则目录：每条规则的编号、默认级别、含义、依据和修法。

新增一条规则：在 RULES 里加一项，再到 checks.mjs 写对应的检查函数
（用 report(ctx, "前缀-编号", …) 登记发现），然后运行 scripts/selftest.mjs ——
它要求每条规则都有能触发它的用例。
调整某条规则的轻重或关掉它：不用改这里，改 standard.toml 的 [levels]。
 */

const rule = (id, severity, area, title, why, fix) => ({ id, severity, area, title, why, fix });

export const RULES = [
  rule("AGENTS-01", "error", "AGENTS.md", "根目录缺少 AGENTS.md",
    "AGENTS.md 开放格式：放在仓库根目录，Codex、Cursor、Copilot 等 30 多种 agent 都会读。",
    "运行 `agent_stds.mjs init`，或手动创建。"),
  rule("AGENTS-02", "error", "AGENTS.md", "指令文件名不是精确的 AGENTS.md",
    "文件名区分大小写，Linux 上 agents.md 不会被发现。",
    "重命名为 AGENTS.md。"),
  rule("AGENTS-03", "error", "AGENTS.md", "AGENTS.md 编码或内容有问题",
    "agent 按 UTF-8 读取，其它编码会变成乱码；空文件等于没有指令。",
    "另存为 UTF-8（无 BOM），并写入内容。"),
  rule("AGENTS-04", "error", "AGENTS.md", "AGENTS.md 缺少章节，或章节只有标题",
    "agents.md 官方建议覆盖：项目简介、构建与测试命令、代码风格、测试说明、安全事项。",
    "按 standard.toml 的 [agents_md.sections] 补上标题和内容。"),
  rule("AGENTS-05", "warning", "AGENTS.md", "AGENTS.md 篇幅不合适",
    "它每次会话都进上下文：太长挤占注意力，太短说明信息不足。细节应放进 .agents/docs/ 再链接过来。",
    "把细节移到 .agents/docs/ 并留一句链接；或调整 standard.toml 的上限。"),
  rule("AGENTS-06", "error", "AGENTS.md", "AGENTS.md 引用了不存在的脚本命令",
    "agents.md 官方说明：列出的命令 agent 会直接执行，命令错了任务就会失败。",
    "改成 package.json、Makefile 里真实存在的脚本或目标。"),
  rule("AGENTS-07", "error", "AGENTS.md", "AGENTS.md 里有失效的链接",
    "agent 会顺着链接去找上下文，死链等于把它带进死胡同。",
    "修正路径，或删掉链接。"),
  rule("AGENTS-08", "warning", "AGENTS.md", "AGENTS.md 里提到的文件不存在",
    "提到的文件已经不在了，说明这段指令可能过时。",
    "更新或删除这个引用。"),
  rule("AGENTS-09", "warning", "AGENTS.md", "存在与 AGENTS.md 仅大小写不同的文件",
    "在区分大小写的文件系统上会出现两份指令，agent 读到哪份不确定。",
    "只保留 AGENTS.md。"),

  rule("SKILL-01", "error", "Skills", "skills 目录里有不成形的目录",
    "既没有 SKILL.md，也不包含子 skill，不会被任何 agent 发现。",
    "补上 SKILL.md，或把它挪走。"),
  rule("SKILL-02", "error", "Skills", "SKILL.md 文件名或编码有问题",
    "Agent Skills 标准要求文件名是精确的 SKILL.md；在区分大小写的文件系统上，skill.md 不会被识别。",
    "重命名为 SKILL.md；另存为 UTF-8（无 BOM）。"),
  rule("SKILL-03", "error", "Skills", "SKILL.md 的 frontmatter 缺少 name 或 description",
    "这两个是开放标准仅有的必填字段；按标准的客户端实现指南，缺了 description 的 skill 会被跳过。",
    "补上 frontmatter。"),
  rule("SKILL-04", "error", "Skills", "skill 的 name 不合规，或与目录名不一致",
    "Agent Skills 标准：小写字母、数字、连字符，不超过 64 个字符，不能以连字符开头或结尾，"
    + "没有连续连字符，且必须等于目录名。",
    "按规则改名，目录名与 name 保持一致。"),
  rule("SKILL-05", "warning", "Skills", "skill 的 description 长度不合适",
    "标准上限 1024 字符；模型的技能目录里只有 name 和 description，太短就没有足够线索判断何时调用。",
    "写清「做什么、何时用」，细节移入正文。"),
  rule("SKILL-06", "info", "Skills", "frontmatter 里有标准之外的字段",
    "开放标准只定义了 6 个顶层字段，其中 metadata 的值是字符串；其它字段和嵌套键不在标准里，"
    + "不认识它们的 agent 会忽略。",
    "关键指令不要写在标准之外的字段里。"),
  rule("SKILL-07", "warning", "Skills", "SKILL.md 正文为空或过长",
    "正文为空，skill 就没有内容；超过约 500 行应拆到 references/ 按需加载。",
    "补写正文，或拆分到 references/。"),
  rule("SKILL-08", "error", "Skills", "SKILL.md 与随附文件对不上",
    "引用的 references/、scripts/、assets/ 文件不存在会误导模型；没被引用的文件是死重量。引用解析顺序：本技能目录 → 项目根（引用项目自己的门禁脚本） → 同根其它技能目录（跨技能引用），都不存在才报。",
    "补上被引用的文件，或在 SKILL.md 里写明每个文件何时使用。"),
  rule("SKILL-09", "warning", "Skills", "同名 skill 出现在多个位置",
    "同名 skill 有多份时，加载哪一份不确定。指向同一个目录的链接不算重复。",
    "只保留一处，其余位置放指向它的链接。"),

  rule("DOCS-01", "error", "docs", ".agents/docs/ 缺失或没有文档",
    "本标准把细节文档放在 .agents/docs/，由 AGENTS.md 链接过去，让 AGENTS.md 保持简短。",
    "运行 `agent_stds.mjs init`，或创建 .agents/docs/。"),
  rule("DOCS-02", "error", "docs", "缺少标准要求的文档",
    "清单见 standard.toml 的 [docs]。",
    "运行 `agent_stds.mjs init` 补齐，或调整清单。"),
  rule("DOCS-03", "warning", "docs", "有文档无法从索引到达",
    "从索引沿链接走不到的文档，人和 agent 都很难发现。",
    "在索引或相关文档里加上链接。"),
  rule("DOCS-04", "warning", "docs", "文档里有失效的链接",
    "死链会让 agent 找不到它被指向的上下文。",
    "修正路径，或删掉链接。"),

  rule("GEN-01", "warning", "通用", "脚手架占位符还没有填写",
    "`<<待填写…>>` 是脚手架留下的待办；填完之前，这些文件只有骨架。",
    "逐个替换成项目里的真实内容。"),
  rule("SEC-01", "error", "通用", "agent 配置里有疑似密钥",
    "这些文件会进仓库、被分发给各个 agent；密钥应通过环境变量或本地配置提供。",
    "撤销并轮换这个密钥，改用环境变量引用。"),
  rule("SEC-02", "warning", "通用", "agent 配置里有个人机器的绝对路径",
    "别人和 CI 上不存在这个路径。",
    "改成仓库相对路径。"),
];

export const RULE_MAP = Object.fromEntries(RULES.map((r) => [r.id, r]));
