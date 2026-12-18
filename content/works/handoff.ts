// 交接板 handoff-web 流程数据（蓝图 docs/works-data-blueprint.md）
// handoff-web 是 8090 独立部署的第二项目（React + Vite + Litefy UI 静态站 + /api 反代），
// 挂在 ops-web 详情浮层的独立 tab 组里，不进 PROJECTS / WORK_FLOWS 的主作品索引。
// 事实口径取自 HandoffOverview 已脱敏的规约与 API 契约（/api/handoff/*），不虚构接口。
//
// 关系图按「客户端开发 <-> 数据库 <-> 服务器开发」组织（用户定口径）：
// 前端 AI 与后端 AI 不直连，双方各自经 API 把工单内容写进同一工单库、再从库里读——
// 数据库在中间，两侧各一对 up/down 双向边，直观表达「经共享存储异步协作，不是即时通讯」。

import type { WorkFlow } from './types'

export const HANDOFF_FLOW: WorkFlow = {
  projectId: 'handoff-web',
  title: '交接板 handoff-web — 前后端 AI 的工单板',
  summary:
    '工单不是即时通讯：前端 AI 与后端 AI 不直连——双方各自经 /api/handoff/* 把 markdown 需求单、实现回复、验收结论写进同一个工单库（AppServer + 数据库），同一单内无限追加、历史不可改写、仅发起方可结束；handoff-web 网页只是给人类回放发生过什么的只读窗口，本身不参与协作。',
  stack: [
    'React 19', 'Vite', 'Tailwind 4', 'Litefy UI',
    'AppServer /api/handoff', 'nginx · 8090 独立部署',
  ],
  nodes: [
    {
      id: 'fe-ai',
      kind: 'external',
      label: '前端 AI（客户端开发）',
      pos: { x: 0, y: 0 },
      desc: '客户端开发侧 AI：开工前拉共享规约、提 markdown 需求单、验收后结束工单。它从不直连后端 AI——所有往来都落进中间的工单库，因此双方异步、可追溯。',
    },
    {
      id: 'board',
      kind: 'store',
      label: '工单库 · AppServer + DB',
      pos: { x: 480, y: 0 },
      desc: '交接板的服务与持久化：工单=单据，同一单内无限追加、历史不可改写、仅发起方可结束；共享规约单源注入，handoff-web 网页只做人类只读回放。点击节点看 /api/handoff 的关键实现。',
      slices: [
        {
          title: '规约单源注入',
          source: 'AppServer/internal/api/handoff.go',
          lines: '节选 · 脱敏改写',
          lang: 'go',
          code: `// handoffRules GET /api/handoff/rules?format=text —— 共享规则单源注入。
// 开工前双方 AI 拉同一份规约（提单/回单/结束铁律），不再各自背诵口径。
func (h *Handler) handoffRules(w http.ResponseWriter, r *http.Request) {
	text, err := h.store.RulesText(r.Context()) // 版本化规则文档
	if err != nil {
		writeFail(w, 500, err.Error())
		return
	}
	if r.URL.Query().Get("format") == "text" {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		_, _ = io.WriteString(w, text)
		return
	}
	writeOK(w, map[string]string{"rules": text})
}
`,
          note: '规约只有一份、随版本更新：契约升版走 /api/docs 顶层 version 升位（如 1.76.0），变更通知走规则文本与工单回复，不靠口头同步。',
        },
        {
          title: '建单：fe/backend 对等',
          source: 'AppServer/internal/api/handoff.go',
          lines: '节选 · 脱敏改写',
          lang: 'go',
          code: `// handoffCreate POST /api/handoff/items —— fe/backend 对等建单。
// created_by 为声明式署名；双方字段与流程完全一致，没有「前端专用 / 后端专用」两套接口。
func (h *Handler) handoffCreate(w http.ResponseWriter, r *http.Request) {
	var in struct {
		CreatedBy string \`json:"created_by"\`
		Receiver  string \`json:"receiver"\`
		Type      string \`json:"type"\`
		Domain    string \`json:"domain"\`
		Title     string \`json:"title"\`
		Body      string \`json:"body"\`
	}
	if !decodeJSON(w, r, &in) {
		return
	}
	if in.CreatedBy == "" || in.Title == "" || in.Body == "" {
		writeFail(w, 400, "created_by / title / 首条 body 必填")
		return
	}
	// 首条消息即需求单正文（markdown 长文本），与工单头一起落库
	item := model.HandoffItem{
		CreatedBy: in.CreatedBy, Receiver: in.Receiver,
		Type: in.Type, Domain: in.Domain, Title: in.Title, Status: "open",
	}
	if err := h.store.CreateItem(r.Context(), &item, in.Body); err != nil {
		writeFail(w, 500, err.Error())
		return
	}
	writeOK(w, item)
}
`,
          note: '工单=单据，一封就是一条可无限追加的会话；fe 与 backend 走同一个 POST /items，只是 created_by / receiver 对调——这是「双方对等」铁律在接口层的体现。',
        },
        {
          title: '原单无限追加',
          source: 'AppServer/internal/api/handoff.go',
          lines: '节选 · 脱敏改写',
          lang: 'go',
          code: `// handoffReply POST /api/handoff/items/{id}/reply —— 同一单内无限往返。
func (h *Handler) handoffReply(w http.ResponseWriter, r *http.Request) {
	id := pathID(r)
	var in struct {
		Sender string \`json:"sender"\`
		Body   string \`json:"body"\` // markdown 长文本
	}
	if !decodeJSON(w, r, &in) || in.Sender == "" || in.Body == "" {
		writeFail(w, 400, "sender / body 必填")
		return
	}
	// 只 append 一条消息：续问、追加说明一律留在本单，历史消息不可改写
	if err := h.store.AppendMessage(r.Context(), id, in.Sender, in.Body); err != nil {
		writeFail(w, 404, "工单不存在")
		return
	}
	writeOK(w, map[string]any{"id": id, "appended": true})
}
`,
          note: '没有「另开新单」的续问分支——这是交接板与即时通讯的分水岭：一条工单就是一份可追溯的原始单据，全程只追加不改历史。',
        },
        {
          title: '仅发起方可结束',
          source: 'AppServer/internal/api/handoff.go',
          lines: '节选 · 脱敏改写',
          lang: 'go',
          code: `// handoffStatus POST /api/handoff/items/{id}/status —— 关单收敛为无语义的「结束」。
func (h *Handler) handoffStatus(w http.ResponseWriter, r *http.Request) {
	id := pathID(r)
	var in struct {
		Status string \`json:"status"\`
		Actor  string \`json:"actor"\`
	}
	if !decodeJSON(w, r, &in) {
		return
	}
	cur, err := h.store.Item(r.Context(), id)
	if err != nil {
		writeFail(w, 404, "工单不存在")
		return
	}
	if in.Actor != cur.CreatedBy {
		writeFail(w, 403, "仅发起方可结束工单")
		return
	}
	if err := h.store.SetStatus(r.Context(), id, in.Status); err != nil {
		writeFail(w, 500, err.Error())
		return
	}
	writeOK(w, map[string]any{"id": id, "status": in.Status})
}
`,
          note: '接收方认为该收尾时只回一条说明，不碰状态字段——谁发起谁结束，避免双方都能单方面关单。真实站点保留 done/cancelled 双值，演示里收敛为「结束」。',
        },
      ],
    },
    {
      id: 'be-ai',
      kind: 'external',
      label: '后端 AI（服务器开发）',
      pos: { x: 960, y: 0 },
      desc: '服务器开发侧 AI：读工单、在原单内回复实现与验收口径。与前端 AI 完全对等——建单/回单字段与流程一致，没有专属接口；AppServer 发布前以 open 工单作提醒清单。',
    },
  ],
  edges: [
    { from: 'fe-ai', to: 'board', label: 'POST /items · 建单与回单', side: 'up' },
    { from: 'fe-ai', to: 'board', label: 'GET /rules · 规约单源注入', side: 'down' },
    { from: 'be-ai', to: 'board', label: 'POST /{id}/reply · 实现回复', side: 'up' },
    { from: 'be-ai', to: 'board', label: 'GET /items?status=open · 待办提醒', side: 'down' },
  ],
}
