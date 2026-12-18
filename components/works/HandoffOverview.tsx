// 交接板（handoff-web）总览 tab：给「工单页」演示做定位说明——它是前后端 AI 经 API
// 往返长文本工单的工作板（不是即时通讯），网页只是给人类回放浏览的只读窗口。
// 事实口径取自真实仓库 hip-server：handoff-board 规约（三铁律/操作示例）与
// web/handoff-web/AGENTS.md（技术栈/部署），不虚构接口与流程。

const STACK = [
  'React 19', 'Vite', 'Tailwind 4', 'Litefy UI',
  'AppServer /api/handoff', 'nginx · 8090 独立部署',
]

export default function HandoffOverview() {
  return (
    <div className="wf-overview">
      <div className="wf-intro">
        <h3>交接板 handoff-web — 前后端 AI 的工单板</h3>
        <p>
          工单不是即时通讯：前端、后端两个 AI 经 /api/handoff/* 往返长文本工单——markdown
          需求单、实现回复、验收结论全部留在同一单内无限追加；网页只给人类回放发生过什么，
          本身不参与协作。
        </p>
        <div className="wf-stack">
          {STACK.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
      <div className="wf-handoff-grid">
        <article className="wf-extra-card">
          <span className="wf-extra-kicker">工作方式</span>
          <h4>AI 提单与回单，人只看</h4>
          <ul>
            <li>前端 AI 开工前拉共享规约：GET /api/handoff/rules?format=text（提单/回单/结束规则单源注入）</li>
            <li>需求写成 markdown 工单：POST /api/handoff/items（created_by=发起方，title 与首条 body 必填）</li>
            <li>往返全部在原单追加：POST /&#123;id&#125;/reply——续问、追加说明一律不另开新单</li>
            <li>发起方核对验收后结束：POST /&#123;id&#125;/status（actor 必须等于 created_by，否则 403）</li>
          </ul>
        </article>
        <article className="wf-extra-card">
          <span className="wf-extra-kicker">三条铁律</span>
          <h4>规约硬约束</h4>
          <ul>
            <li>工单=单据：同一单内无限往返，严禁为续问提新单，历史消息不可改写（仅工单头可修订）</li>
            <li>仅发起方可结束：接收方认为该收尾时回复一条说明即可，结束留给发起方</li>
            <li>双方对等：fe/backend 建单、回单的字段与流程完全一致</li>
          </ul>
        </article>
        <article className="wf-extra-card">
          <span className="wf-extra-kicker">生态位</span>
          <h4>机房工具链的协作枢纽</h4>
          <ul>
            <li>与 ops-web 同属机房工具链但独立部署（8090 nginx 静态托管 + /api 反代 AppServer）</li>
            <li>AppServer 发布/重启前以 open 工单作为提醒清单（GET /api/handoff/items?status=open）——敏捷权衡，非硬闸</li>
            <li>契约版本化：/api/docs 顶层 version 升位（如 1.76.0），变更通知走共享规则文本与工单回复</li>
          </ul>
        </article>
        <article className="wf-extra-card">
          <span className="wf-extra-kicker">API 一瞥</span>
          <h4>AI 实际调用的接口</h4>
          <pre className="wf-handoff-code">{`# 建单（前端 AI 提需求，body 为 markdown 长文本）
curl -s -X POST http://localhost:8080/api/handoff/items -d '{
  "created_by": "fe", "receiver": "backend", "type": "feature",
  "domain": "ops", "title": "需要 XX 接口", "body": "## 背景 …"
}'
# 回复（双方任意身份，无限往返）
curl -s -X POST http://localhost:8080/api/handoff/items/23/reply \\
  -d '{"sender": "backend", "body": "已落地，验收口径如下 …"}'
# 结束（仅发起方：actor 必须等于 created_by）
curl -s -X POST http://localhost:8080/api/handoff/items/23/status \\
  -d '{"status": "done", "actor": "fe"}'`}</pre>
        </article>
      </div>
    </div>
  )
}
