// AI 协作技能（Agent Skills）展示数据：只收跨项目通用的四个技能。
// 口径与独立技能仓库 D:\Project\agent-skills（Gitee：a1337650/agent-skills）里的 SKILL.md 一致；
// 站点只放简介：/skills 列卡片，/skills/<id>/ 是单个技能的介绍页（做什么、何时用、目录里有什么、怎么工作），
// 介绍页底部再外链到 Gitee 仓库看完整 SKILL.md、脚本与模板，或 `npx skills add` 拉取安装。
// handoff-board 是内部交接板工具的实例规约（随项目 hip-server/web/handoff-web 维护），不属于通用技能，不放这里。

export interface AgentSkill {
  id: string
  name: string
  role: string
  /** 一句话定位：卡片与详情页共用 */
  summary: string
  /** 卡片上的要点 */
  points: string[]
  /** 详情页：什么时候用 */
  when: string[]
  /** 详情页：什么时候不用（没有就省略） */
  notFor?: string[]
  /** 详情页：技能目录里有什么 */
  includes: { path: string; desc: string }[]
  /** 详情页：工作方式，按顺序 */
  workflow: string[]
}

/** 技能专用仓库（Gitee）：独立于技术集，可被 npx skills 直接拉取 */
export const SKILLS_REPO = {
  url: 'https://gitee.com/a1337650/agent-skills',
  git: 'https://gitee.com/a1337650/agent-skills.git',
  /** 仓库里存放技能本体的目录 */
  dir: '.agents/skills',
} as const

/** 技能目录在 Gitee 仓库中的网页地址 */
export const SKILLS_REPO_URL = `${SKILLS_REPO.url}/tree/main/${SKILLS_REPO.dir}`

/** 单个技能在仓库中的目录地址 */
export function skillRepoUrl(id: string): string {
  return `${SKILLS_REPO_URL}/${id}`
}

/** 单个技能的站内介绍页地址 */
export function skillPageHref(id: string): string {
  return `/skills/${id}/`
}

export function getAgentSkill(id: string): AgentSkill | undefined {
  return AGENT_SKILLS.find((s) => s.id === id)
}

/** 安装全部技能的命令（npx skills，Gitee 需用完整 .git 地址） */
export const SKILLS_INSTALL_CMD = `npx skills add ${SKILLS_REPO.git} --skill "*" -g`

/** 只装某一个技能的命令 */
export function skillInstallCmd(id: string): string {
  return `npx skills add ${SKILLS_REPO.git} --skill ${id} -g`
}

export const AGENT_SKILLS: AgentSkill[] = [
  {
    id: 'standardize-agents',
    name: 'standardize-agents',
    role: 'Agent 脚手架',
    summary:
      '用写明的标准审计并搭建项目的 AI agent 配置：AGENTS.md、.agents/skills、.agents/docs；脚本查 25 条可机械判定的事实，模型判断 5 件需要读懂项目的事。',
    points: ['初始化只创建缺失文件，不覆盖已有内容', '检查结果确定、可重复，给行号与修法'],
    when: [
      '检查、审计或规范化一个项目的 agent 配置',
      '给新项目或老项目初始化 AGENTS.md、.agents/skills、.agents/docs 模板',
      '给项目新增一个自己的 skill',
      '修改标准本身：加减规则、调级别、换模板',
    ],
    includes: [
      { path: 'SKILL.md', desc: '入口：红线、选流程、检查 / 脚手架 / 新增 skill / 修改标准' },
      { path: 'standard.toml', desc: '标准清单：规则级别、章节要求、各项上限' },
      { path: 'assets/templates/', desc: '脚手架模板：AGENTS.md、docs 与 skill 骨架' },
      { path: 'references/', desc: '标准说明、写作指南、规则清单' },
      { path: 'scripts/agent_stds.mjs', desc: '命令行入口：check / init / new-skill / rules，零第三方依赖' },
    ],
    workflow: [
      '先选流程：检查 / 脚手架 / 新增 skill / 修改标准',
      '跑脚本查 25 条可机械判定的事实，输出带文件行号与修法',
      '再补 5 件需要读懂项目才能判断的事：命令属实、漏掉的约定、skill 能否被触发、文档是否过时、敏感信息',
      '写文件前先 --dry-run 预览并与你确认目标目录，不覆盖、不删除已有文件',
    ],
  },
  {
    id: 'write-blueprint',
    name: 'write-blueprint',
    role: '模块蓝图',
    summary:
      '模块动工前在 .agents/docs/blueprints/ 写目标态蓝图：做什么、分几步、每步的完成标志；并判定新模块与既有模块是延伸、组合还是覆盖。',
    points: ['蓝图路径镜像源码文件，先于代码存在', '落地后按「组合」小节核对实现与蓝图'],
    when: [
      '模块开工前，要写方案、设计或分步计划',
      '判断新模块与既有模块是延伸、组合还是覆盖',
      '模块落地后，核对实现与蓝图是否一致',
    ],
    notFor: ['蓝图已定稿、施工中只读时的常规开发', '写 .agents/docs/ 常规现状文档或 changelog（那分别是现状与历史）'],
    includes: [
      { path: 'SKILL.md', desc: '入口：何时使用、红线、写蓝图五步' },
      { path: 'scripts/new-blueprint.mjs', desc: '按目标代码文件路径生成同名蓝图骨架（已存在不覆盖）' },
      { path: 'scripts/check-blueprint.mjs', desc: '开工前校验蓝图已存在，报错即停，先补蓝图再动工' },
    ],
    workflow: [
      '写前检索：读同域或可能相关的既有蓝图，判断新模块是延伸、组合还是覆盖',
      '判定组合关系：能组合就只链接、不复述；要覆盖既有模块能力时停下交你裁决',
      '用脚本生成骨架并填目标态：做什么与边界、分几步、每步可核验的完成标志',
      '登记进 .agents/docs/README.md 索引；整文件写完即定稿，施工中只读',
    ],
  },
  {
    id: 'normalize-prompt',
    name: 'normalize-prompt',
    role: 'Prompt 规范化',
    summary:
      '大工程需求先做五维规范化：Goal / Context / Output / Boundary / Qualify；五维齐全直接执行，有缺失才推断补齐并等用户确认。',
    points: ['单文件小改、问答与追问不触发', '推断内容带标注，不把推断写成断语'],
    when: [
      '跨 2 个及以上文件或目录的改动',
      '新建模块、新功能、新方案',
      '需要先调研、拆解、多步计划才能动手',
      '要交付成规模产物（完整文档、报告、表格、PPT、工程代码）',
      '需求宽泛、范围或验收有多种理解',
    ],
    notFor: [
      '单文件小改、改文案、调样式、重命名、修单个小 bug',
      '问答、解释、单句翻译、对已有结果的追问',
      '上一轮规范 Prompt 的确认、修改或取消回复',
    ],
    includes: [
      { path: 'SKILL.md', desc: '入口：大工程判据、红线、五步流程' },
      { path: 'references/template.md', desc: '五维定义、标注写法、固定输出模板、映射细则与示例' },
    ],
    workflow: [
      '判大小：按大工程判据判定，小工程直接按常规流程做，不打扰',
      '把原始需求映射到五维：Goal、Context、Output、Boundary、Qualify，逐维找依据',
      '五维齐全：以这份映射为执行依据直接执行，不输出模板也不问确认',
      '有缺失：只推断缺失项并标【AI 推断补充，请核对】，输出模板与询问话术后停下等确认',
    ],
  },
  {
    id: 'write-visualization',
    name: 'write-visualization',
    role: '算法可视化',
    summary:
      '为算法、数据结构或协议原理制作零依赖单文件 HTML 交互可视化：帧驱动步骤回放，布局尺寸全程锁定不跳动，算法逻辑与权威实现对拍。',
    points: ['固定尺寸：步骤说明卡用 CSS 固定高度，播放全程页面不跳', '帧驱动：任意回退、拖动、跳末尾都只看当前帧'],
    when: [
      '给某个算法、数据结构或协议原理补交互可视化演示',
      '把已有演示改成可回退、可变速的帧回放',
      '排查演示播放 / 单步时布局忽大忽小、页面跳动',
    ],
    notFor: ['只需要静态插图或截图', '需要后端服务或执行任意代码的在线 IDE 式演示'],
    includes: [
      { path: 'SKILL.md', desc: '入口：硬性要求（固定尺寸 / 帧驱动 / 交互 / 算法对拍 / 站点接入）、步骤与自检清单' },
    ],
    workflow: [
      '先定步骤模型：统一状态字段，算法按权威实现逐行翻译，在每个比较、失配、移动、命中处产出帧',
      '写固定尺寸页面：步骤说明卡 CSS 固定高度且不滚动，状态条固定项数不换行、字符行固定宽高；展示页直接内联、高度自然撑开',
      '补齐交互与输入校验：单步 / 播放 / 拖动 / 四档倍速 / 键盘，预设覆盖全部分支',
      '用 Node 脚本对拍可视化算法与内置实现；接入站点同名路由 /lab/<id>/ ↔ /notes/<id>/#小节并核对产物',
    ],
  },
]