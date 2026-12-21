// AI 协作技能（Agent Skills）展示数据：只收跨项目通用的四个技能。
// 口径与 D:\Project\skills 下的 SKILL.md 一致；组件里不硬编码内容。

export interface AgentSkill {
  id: string
  name: string
  role: string
  summary: string
  points: string[]
}

export const AGENT_SKILLS: AgentSkill[] = [
  {
    id: 'standardize-agents',
    name: 'standardize-agents',
    role: 'Agent 脚手架',
    summary:
      '用写明的标准审计并搭建项目的 AI agent 配置：AGENTS.md、.agents/skills、.agents/docs；脚本查 25 条可机械判定的事实，模型判断 5 件需要读懂项目的事。',
    points: ['初始化只创建缺失文件，不覆盖已有内容', '检查结果确定、可重复，给行号与修法'],
  },
  {
    id: 'write-blueprint',
    name: 'write-blueprint',
    role: '模块蓝图',
    summary:
      '模块动工前在 .agents/docs/blueprints/ 写目标态蓝图：做什么、分几步、每步的完成标志；并判定新模块与既有模块是延伸、组合还是覆盖。',
    points: ['蓝图路径镜像源码文件，先于代码存在', '落地后按「组合」小节核对实现与蓝图'],
  },
  {
    id: 'normalize-prompt',
    name: 'normalize-prompt',
    role: 'Prompt 规范化',
    summary:
      '大工程需求先做五维规范化：Goal / Context / Output / Boundary / Qualify；五维齐全直接执行，有缺失才推断补齐并等用户确认。',
    points: ['单文件小改、问答与追问不触发', '推断内容带标注，不把推断写成断语'],
  },
  {
    id: 'handoff-board',
    name: 'handoff-board',
    role: '前后端交接板',
    summary:
      '对话式工单协作规约：同一工单内无限往返、历史不可改写、仅发起方关单；前后端 AI 经共享工单库异步交接，不直连。',
    points: ['地址、角色与取值域集中在 references/config.md', '换项目只改配置页即可复用'],
  },
]