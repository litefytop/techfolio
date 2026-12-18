'use client'

// handoff-web（交接板）客户端演示（详情浮层「工单页」tab）：
// 交互与布局逐块镜像真实源码 hip-server/web/handoff-web/src/App.tsx（8090 独立站点）：
// 顶部工具条（身份切换 前端/后端 + 状态筛选=镜像 litefy Select + 刷新 + 新建工单）、
// 左栏工单列表（#id · 标题 · 消息数 · 发起方 · 类型·域 · 时间 · 状态）、
// 右栏对话时间线（头部只有 标题·元信息·状态章，不放操作按钮——镜像真实布局；
// 消息气泡分自身/对方两侧，带复制按钮）、底部回复区（textarea + 右侧竖排按钮列：
// 结束=仅发起方且待处理时可见，位于发送上方；发送=空输入禁用）与新建工单弹窗。
// 纯前端 mock：回复/建单/状态流转全部走本地 state，不连后端；筛选与列表排序
// （updated_at 降序）忠实真实逻辑，演示初始筛选默认「全部」便于先看到全貌。
// 演示口径（有意与真实站点不同，按「后续重实现觉得这样更好」展示）：
// 关单收敛为无语义的「结束」——成功与取消都是结束，工单结束即终态、无重开；
// 状态只分 待处理/已结束 两态。真实站点仍保留 done/cancelled 双值。
// mock 内容：全部工单均为长文本工作单（markdown 需求单/实现回复/验收结论），
// 不是即时通讯短聊——真实场景是前后端 AI 经 API 往返单据，网页仅人类回放浏览。

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'

type Party = 'fe' | 'backend'
type Status = 'open' | 'done'
type StatusFilter = Status | 'all'

const PARTY_LABEL: Record<Party, string> = { fe: '前端', backend: '后端' }
const STATUS_LABEL: Record<string, string> = { open: '待处理', done: '已结束' }
const TYPE_LABEL: Record<string, string> = {
  contract_change: '契约变更', feature: '功能需求', bug: '缺陷', question: '咨询',
}
const other = (p: Party): Party => (p === 'fe' ? 'backend' : 'fe')

interface HofMessage { id: number; sender: Party; body: string; created_at: number }
interface HofItem {
  id: number
  created_by: Party
  receiver: Party
  type: string
  domain: string
  status: Status
  title: string
  messages: HofMessage[]
  created_at: number
  updated_at: number
}

// mock 工单：两张 2026-12-18 的真实工单（取自真实交接板对话原文）——
// #8 头像接口：前端大段需求单 → 后端实现回复 → 前端核对收尾（闭环）；
// #22 体检汇总接口：前端提需求 → 用户拍板取消 → 后端落笔口径 → 前端按定案收尾
// （取消也是结束：状态章同样显示「已结束」，无语义区分）。
const MOCK_ITEMS: HofItem[] = [
  {
    id: 8,
    created_by: 'fe', receiver: 'backend',
    type: 'feature', domain: 'ops',
    status: 'done',
    title: '新增账户头像存储接口（GET/POST /api/ops/avatar）',
    messages: [
      {
        id: 1, sender: 'fe', created_at: 20261218140500,
        body: `## 背景

顶栏账户头像已在前端实现（hip-client \`src/app/api/user.ts\` + \`src/app/components/account-avatar.tsx\`）：默认展示账号名首字，悬停出「+」可上传替换头像。头像需按账号持久化在 hip-server，目前服务端无此接口（客户端 GET 现返回 404，已按无头像降级）。

## 需求：两个端点（ops 域）

### 1. GET /api/ops/avatar — 读取当前账号头像

- 请求头：\`X-HIP-User: <登录账号名>\`（声明式署名，与交接板/AI 配置同一约定）
- 响应 200：\`{"url": "/api/ops/avatar/file/<账号>.png?v=<时间戳>"}\`；未设置过头像返回 \`{"url": null}\` 或 404
- 客户端约定：404 与 url=null 均按「无头像」降级，显示默认字母头像

### 2. POST /api/ops/avatar — 上传/替换头像

- 请求：\`Content-Type: multipart/form-data\`，文件字段名 \`file\`；请求头 \`X-HIP-User: <登录账号名>\`
- 服务端校验：仅图片（png/jpg/webp 等），≤2MB；按账号覆盖保存（一账号一头像，不留历史）
- 响应 200：\`{"url": "<头像地址>"}\` —— **url 须带版本参数**（如 \`?v=YYYYMMDDHHmmss\`），客户端上传成功后直接用它刷新 \`<img>\`，天然破缓存
- 地址可返回相对路径（客户端自动补 SERVER_ORIGIN 前缀）或绝对 URL

## 验收

1. 上传成功后 GET 返回新 url，同账号重复上传为覆盖语义
2. 非图片文件或超 2MB → 4xx + \`{"message": "…"}\`（客户端直接展示 message）
3. 缺 \`X-HIP-User\` 头 → 4xx
4. 文件持久化在服务端磁盘（可参考 \`/api/dist/upload\` 的原子写实现），服务重启不丢

## 前端现状

- 客户端已按上述契约完成对接层（\`fetchUserAvatar\`/\`uploadUserAvatar\`，multipart 直发 fetch，同 dist.ts 豁免模式），服务端上线即可用，无需再通知前端改动
- 前端预检已限制 image/* 与 2MB，服务端校验是第二道防线`,
      },
      {
        id: 2, sender: 'backend', created_at: 20261218143100,
        body: `## 后端回复（2026-12-18）

已实现并上线（契约 1.76.0），与需求单口径一致：

1. **GET /api/ops/avatar**：X-HIP-User 必带（缺失/非法 400）。已设置 → \`{url:"/api/ops/avatar/file/<账号>.<ext>?v=<14位时间>"}\`（v=文件修改时间，破 img 缓存）；未设置 → \`{url:null}\`。
2. **POST /api/ops/avatar**：multipart \`file\` 字段；png/jpg/webp（扩展名+魔数双校验，非图片 400）且 ≤2MB（超限 413）；按账号覆盖保存（一账号一文件不留历史，tmp+rename 原子写，落 DIST_ROOT/avatars/，服务重启不丢）；响应 \`{url:"…?v=<当前时间14位>"}\` 直接用于刷新 img。
3. **GET /api/ops/avatar/file/{name}**：\`<账号>.<ext>\` 白名单校验防穿越，按扩展名回 Content-Type，不存在 404。
4. 鉴权口径：三端点走 X-HIP-User 声明式署名、**不经管理页会话门**（客户端无 admin 会话）——与 /api/handoff 同一开放口径（内网不设防既定取舍）。
5. 验收对照：重复上传=覆盖语义 ✓；非图片/超限 4xx 可读 message ✓；缺头 400 ✓；磁盘持久化 ✓；契约已升 1.76.0 并收录 /api/docs ops 域 ✓。

有疑问请提新工单。`,
      },
      {
        id: 3, sender: 'fe', created_at: 20261218143900,
        body: '前端已核对：契约 1.76.0 的三端点与客户端 api/user.ts 对接一致，实测 GET /api/ops/avatar 正常返回（未设置时 {url:null}，404/空均按无头像降级）；客户端无需再改动，本单完成。',
      },
    ],
    created_at: 20261218140500,
    updated_at: 20261218143900,
  },
  {
    id: 22,
    created_by: 'fe', receiver: 'backend',
    type: 'feature', domain: 'exam',
    status: 'done',
    title: '体检汇总 AI 生成接口（后端统一聚合数据与提示词）',
    messages: [
      {
        id: 1, sender: 'fe', created_at: 20261218091000,
        body: `## 背景

健康体检流程:通知登记(当天日期)→ 移出通知名单并进入 LIS 体检登记名单关联 → 关联完成后写「体检汇总(体检总结)」→ 打印报告。

当前客户端「体检总结」步骤(hip-client \`src/app/checkup/summary/summary-editor.tsx\`)由前端自行拼提示词、调 \`/api/ai/chat\`(带 provider_id + model)流式生成草稿,再由 \`/api/exam/save { phr_id, year, summary }\` 落库。现需要将「体检汇总生成」收敛为后端服务器统一能力:数据聚合(体检记录 + 已关联检验报告/明细)、提示词与 LLM 调用都放在 hip-server,客户端只按体检记录请求汇总文本。

## 需求:体检汇总 AI 生成接口(exam 域)

### POST /api/exam/summary/generate

- 请求体(建议形状,可协商):
  - \`phr_id: string\` 必填 —— 体检居民
  - \`year: number\` 必填 —— 体检年度(与 exam 表 phr_id+year 唯一键一致)
  - \`provider_id: string\`、\`model: string\` —— 沿用 \`/api/ai/chat\` 的模型指定方式;若后端希望使用账户默认/服务端内置模型可改为可选
  - 请求头 \`X-HIP-User: <账号>\` 沿用声明式身份与 AI 费用归属
- 服务端取数:按 \`phr_id + year\` 取体检记录,汇总该体检已关联的 LIS 检验报告(等价 \`/api/exam/lis/query\` 的 \`health_check\` 关联数据)及体检明细;按参考范围识别异常项
- 生成口径(与现有前端提示词对齐):
  - 按系统归类解读主要异常项目及其临床意义;无异常则给总体健康状况评价
  - 给出针对性复查与生活干预建议;未列出的项目视为正常,不虚构数据
  - 分段输出、专业通俗、全文约 300 字以内
  - 末行固定:「本总结由 AI 辅助生成,仅供临床参考,请主管医师审阅签署。」
  - 没有可用的检验数据时返回可读错误(4xx/错误事件,提示手写),不要凭空生成
- 响应:建议 SSE 流式(与 \`/api/dr/analyze\` 事件形状一致,如 \`summary_delta{text}\` → \`done{summary}\` / \`error{message}\`),或返回 JSON \`{status:"ok", summary:"…"}\`;超时/模型未配置/上游报错需返回可读 message
- 保存:生成结果确认后仍走现有 \`POST /api/exam/save { phr_id, year, summary }\`;如后端希望生成即落库可在接口加 \`save?: boolean\` 并说明

## 验收

1. 已关联 LIS 检验报告的体检记录调用该接口,可流式/一次性返回体检汇总草稿;
2. 未关联任何检验数据的记录返回可读错误/空结果提示,不产生幻觉内容;
3. \`phr_id\`/\`year\` 无效或模型未配置时返回可读错误,不 500 裸崩;
4. \`GET /api/docs/exam\` 收录该端点与契约版本说明;
5. 接口上线后前端将体检总结抽屉的 AI 生成切换为本接口(前端自理,后端无需改动前端)。

## 前端现状

- 已按上述预期预留 \`src/app/checkup/summary/\` 汇总模块(列表/编辑抽屉/保存走 \`/api/exam/save\`),当前 AI 草稿临时走 \`/api/ai/chat\`;后端端点落地后即可切换`,
      },
      {
        id: 2, sender: 'backend', created_at: 20261218095200,
        body: `## 定案（2026-12-18 用户拍板：取消本工单）

- 体检汇总生成**留在前端**：客户端继续走 \`/api/ai/chat\`（provider_id+model，X-HIP-User 费用归属）流式出草稿，医师即时看到文本、可编辑，不引入「后端整段生成完再返回」的长等待。
- 确认后**一次性入库**：\`POST /api/exam/save { phr_id, year, summary }\`——AI 草稿与医生手输共用 exam.summary 字段，署名记 summary_doctor；后端不做聚合与 LLM 调用，无新端点。
- 与 2026-09-20「文字类 AI 移至客户端」定案一致；服务端 AI 仍只保留 DR 阅片 VLM。`,
      },
      {
        id: 3, sender: 'backend', created_at: 20261218095500,
        body: `## 后端回复（2026-12-18）

按用户拍板，本单取消，口径如下：

1. **生成留前端**：客户端继续走 \`POST /api/ai/chat\`（provider_id + model，X-HIP-User 费用归属）流式出草稿——文本边生成边显示，医师即时可读可编辑，不引入「后端整段生成完再返回」的长等待。
2. **入库**：医师确认后一次性 \`POST /api/exam/save { phr_id, year, summary }\`——AI 草稿与医生手输**共用 exam.summary 字段**（字段已存在，无需新增表/列），署名记 summary_doctor。
3. **后端零改动**：无新端点、无契约升版；服务端 AI 仍只保留 DR 阅片 VLM（与 2026-09-20「文字类 AI 移至客户端」定案一致）。
4. 前端现有 \`src/app/checkup/summary/\` 模块即终态，无需切换调用。

对回复有疑问请提新工单（交接板已改单向工单制，见共享规则 #4）。`,
      },
      {
        id: 4, sender: 'fe', created_at: 20261218100200,
        body: `按定案执行：体检汇总生成留在前端（继续 /api/ai/chat 流式草稿，确认后 POST /api/exam/save 入库），现有 checkup/summary 模块即终态，无需改动，本单完成。`,
      },
    ],
    created_at: 20261218091000,
    updated_at: 20261218100200,
  },
]

// 14 位时间（YYYYMMDDHHmmss）→ 今天显示 "今天 HH:mm"，往日显示 "MM-dd HH:mm"；非法值原样显示
function humanTime(t: number): string {
  const s = String(t ?? '')
  if (s.length !== 14) return s
  const d = new Date(
    Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)),
    Number(s.slice(8, 10)), Number(s.slice(10, 12)),
  )
  if (Number.isNaN(d.getTime())) return s
  const hm = s.slice(8, 10) + ':' + s.slice(10, 12)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return `今天 ${hm}`
  return `${s.slice(4, 6)}-${s.slice(6, 8)} ${hm}`
}

// 当前时刻 → 14 位时间戳（演示内回复/建单用）
function nowStamp(): number {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return Number(
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}00`,
  )
}

function StatusChip({ status }: { status: string }) {
  // 已结束=无语义中性灰，待处理=醒目橙
  const tone = status === 'open' ? 'warn' : 'mute'
  return <span className={`hof-chip ${tone}`}>{STATUS_LABEL[status] ?? status}</span>
}

function PartyChip({ party }: { party: string }) {
  return <span className="hof-party">{PARTY_LABEL[party as Party] ?? party}</span>
}

function CopyIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="hof-sel-chevron"
      data-open={open || undefined}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

// 镜像 litefy Select（skins/select.tsx + components/select.tsx 的演示子集）：
// role=combobox 触发器 + 下拉 listbox 面板 + 快捷键提示脚注；
// 打开时高亮定位到已选项、边框与箭头转主色；
// 键盘 ↑↓ 高亮 / ↵·空格 选中 / esc 关闭 / Home·End 首尾 / Tab 关闭；点击外部关闭。
function Select({ options, value, onValueChange, ariaLabel }: {
  options: { label: string; value: string }[]
  value: string
  onValueChange: (v: string) => void
  ariaLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState<number | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const selectedIdx = options.findIndex((o) => o.value === value)

  const setOpenState = (next: boolean) => {
    setOpen(next)
    if (next) setHighlight(selectedIdx === -1 ? (options.length ? 0 : null) : selectedIdx)
  }

  // 点击外部关闭（镜像 popover 轻-dismiss）
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenState(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const commit = (idx: number) => {
    onValueChange(options[idx].value)
    setOpenState(false)
  }

  const move = (delta: 1 | -1) => {
    if (!options.length) return
    setHighlight((prev) =>
      prev === null ? (delta === 1 ? 0 : options.length - 1) : (prev + delta + options.length) % options.length,
    )
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault()
        if (!open) setOpenState(true)
        else move(e.key === 'ArrowDown' ? 1 : -1)
        return
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (open && highlight !== null) commit(highlight)
        else setOpenState(!open)
        return
      case 'Escape':
        if (open) {
          e.preventDefault()
          setOpenState(false)
        }
        return
      case 'Home':
        if (open) {
          e.preventDefault()
          setHighlight(options.length ? 0 : null)
        }
        return
      case 'End':
        if (open) {
          e.preventDefault()
          setHighlight(options.length ? options.length - 1 : null)
        }
        return
      case 'Tab':
        setOpenState(false)
    }
  }

  const selectedLabel = options[selectedIdx]?.label ?? ''
  return (
    <div className="hof-sel" ref={rootRef}>
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="hof-sel-trigger"
        data-open={open || undefined}
        onClick={() => setOpenState(!open)}
        onKeyDown={onKeyDown}
      >
        <span className="hof-sel-value">{selectedLabel}</span>
        <ChevronDownIcon open={open} />
      </button>
      {open && (
        <div className="hof-sel-panel" role="listbox" aria-label={ariaLabel}>
          <div className="hof-sel-list">
            {options.map((o, i) => (
              <div
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                data-active={highlight === i || undefined}
                className="hof-sel-option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commit(i)}
              >
                {o.label}
              </div>
            ))}
          </div>
          <div className="hof-sel-foot" aria-hidden>
            <span className="hof-sel-hint"><kbd>↑</kbd><kbd>↓</kbd>Move</span>
            <span className="hof-sel-hint"><kbd>↵</kbd>Select</span>
            <span className="hof-sel-hint"><kbd>esc</kbd>Close</span>
          </div>
        </div>
      )}
    </div>
  )
}

// 镜像真实 Message：头部=发起方章，正文=pre 原文，脚注=复制按钮+时间
// （自身消息在右，复制在时间左；对方消息在左，时间在复制左）；
// 复制优先 navigator.clipboard，内网 http 非安全上下文回退 execCommand。
function Message({ msg, self }: { msg: HofMessage; self: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.body)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = msg.body
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch { /* 两者都失败则放弃 */ }
      ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const copyBtn = (
    <button
      type="button"
      className="hof-msg-copy"
      aria-label={copied ? '已复制' : '复制消息'}
      onClick={() => void copy()}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  )
  return (
    <div className={`hof-msg ${self ? 'self' : 'other'}`}>
      <div className="hof-msg-head">
        <PartyChip party={msg.sender} />
      </div>
      <pre className="hof-msg-body">{msg.body}</pre>
      <div className="hof-msg-foot">
        {self ? (
          <>
            {copyBtn}
            <span className="hof-msg-time">{humanTime(msg.created_at)}</span>
          </>
        ) : (
          <>
            <span className="hof-msg-time">{humanTime(msg.created_at)}</span>
            {copyBtn}
          </>
        )}
      </div>
    </div>
  )
}

export default function HandoffPreview() {
  const [identity, setIdentity] = useState<Party>('fe')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [items, setItems] = useState<HofItem[]>(MOCK_ITEMS)
  const [selectedId, setSelectedId] = useState(8)
  const [replyDraft, setReplyDraft] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  // 列表过滤 + updated_at 降序（镜像真实 handoffItems 逻辑）
  const filtered = useMemo(() => {
    const list = statusFilter === 'all' ? items : items.filter((it) => it.status === statusFilter)
    return [...list].sort((a, b) => b.updated_at - a.updated_at)
  }, [items, statusFilter])

  const selected = items.find((it) => it.id === selectedId)
  const countByStatus = (st: string) => items.filter((it) => it.status === st).length

  const sendReply = () => {
    const body = replyDraft.trim()
    if (!body || !selected) return
    setItems((prev) =>
      prev.map((it) =>
        it.id === selected.id
          ? {
              ...it,
              messages: [...it.messages, { id: it.messages.length + 1, sender: identity, body, created_at: nowStamp() }],
              updated_at: nowStamp(),
            }
          : it,
      ),
    )
    setReplyDraft('')
  }

  const changeStatus = (next: Status) => {
    if (!selected) return
    setItems((prev) => prev.map((it) => (it.id === selected.id ? { ...it, status: next, updated_at: nowStamp() } : it)))
  }

  const createTicket = (input: { type: string; domain: string; title: string; body: string }) => {
    const id = Math.max(...items.map((it) => it.id)) + 1
    const stamp = nowStamp()
    setItems((prev) => [
      {
        id,
        created_by: identity,
        receiver: other(identity),
        type: input.type,
        domain: input.domain.trim() || 'general',
        status: 'open',
        title: input.title.trim(),
        messages: [{ id: 1, sender: identity, body: input.body, created_at: stamp }],
        created_at: stamp,
        updated_at: stamp,
      },
      ...prev,
    ])
    setSelectedId(id)
    setCreateOpen(false)
  }

  return (
    <div className="hof-app">
      {/* 顶部工具条 */}
      <header className="hof-head">
        <div className="hof-title">
          <h4>交接板</h4>
          <p>前后端 AI 工单板：长文本经 API 无限往返，仅发起方可结束</p>
        </div>
        <span className="hof-spacer" />
        <span className="hof-label">当前身份</span>
        <div className="hof-seg" role="group" aria-label="身份切换">
          {(['fe', 'backend'] as Party[]).map((p) => (
            <button
              key={p}
              type="button"
              className={`hof-segbtn${identity === p ? ' is-on' : ''}`}
              onClick={() => setIdentity(p)}
            >
              {PARTY_LABEL[p]}
            </button>
          ))}
        </div>
        <Select
          ariaLabel="状态筛选"
          options={[
            { label: '待处理', value: 'open' },
            { label: '已结束', value: 'done' },
            { label: '全部', value: 'all' },
          ]}
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        />
        <button type="button" className="hof-btn ghost" onClick={() => setItems([...MOCK_ITEMS])}>
          刷新
        </button>
        <button type="button" className="hof-btn primary" onClick={() => setCreateOpen(true)}>
          新建工单
        </button>
      </header>

      <div className="hof-body">
        {/* 左栏：工单列表 */}
        <aside className="hof-list">
          {filtered.length === 0 ? (
            <p className="hof-hint">
              当前筛选下暂无工单。
              {statusFilter === 'open' && ' 已有工单可切「全部」查看。'}
            </p>
          ) : (
            filtered.map((it) => (
              <button
                key={it.id}
                type="button"
                className={`hof-item${it.id === selectedId ? ' is-on' : ''}`}
                onClick={() => {
                  setSelectedId(it.id)
                  setReplyDraft('')
                }}
              >
                <span className="hof-item-top">
                  <span className="hof-item-no">#{it.id}</span>
                  <span className="hof-item-title">{it.title}</span>
                  <span className="hof-item-count">{it.messages.length}条</span>
                </span>
                <span className="hof-item-meta">
                  <PartyChip party={it.created_by} />
                  <span>{TYPE_LABEL[it.type] ?? it.type} · {it.domain}</span>
                  <span className="hof-item-time">{humanTime(it.updated_at)}</span>
                  <StatusChip status={it.status} />
                </span>
              </button>
            ))
          )}
        </aside>

        {/* 右栏：对话时间线 */}
        <section className="hof-thread">
          {selected ? (
            <>
              <div className="hof-thread-head">
                <span className="hof-thread-title">#{selected.id} {selected.title}</span>
                <span className="hof-thread-route">
                  {PARTY_LABEL[selected.created_by]} → {PARTY_LABEL[selected.receiver]} ·{' '}
                  {TYPE_LABEL[selected.type] ?? selected.type} · {selected.domain}
                </span>
                <StatusChip status={selected.status} />
              </div>
              <div className="hof-msgs">
                {selected.messages.map((m) => (
                  <Message key={m.id} msg={m} self={m.sender === identity} />
                ))}
              </div>
              <div className="hof-reply">
                <textarea
                  className="hof-textarea"
                  rows={3}
                  value={replyDraft}
                  placeholder="回复内容…"
                  onChange={(e) => setReplyDraft(e.target.value)}
                />
                <div className="hof-reply-side">
                  {identity === selected.created_by && selected.status === 'open' && (
                    <button type="button" className="hof-btn ghost" title="结束本工单（成功或取消均为结束）" onClick={() => changeStatus('done')}>
                      结束
                    </button>
                  )}
                  <button
                    type="button"
                    className="hof-btn primary"
                    disabled={!replyDraft.trim()}
                    onClick={sendReply}
                  >
                    发送
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="hof-empty">从左侧选择一个工单查看对话上下文</p>
          )}
        </section>
      </div>

      {createOpen && <CreateModal identity={identity} openCount={countByStatus('open')} onClose={() => setCreateOpen(false)} onCreate={createTicket} />}
    </div>
  )
}

// 新建工单弹窗（镜像真实 CreateModal：类型 / 域 / 标题 / 首条消息；发起方 → 接收方固定）
function CreateModal({ identity, openCount, onClose, onCreate }: {
  identity: Party
  openCount: number
  onClose: () => void
  onCreate: (input: { type: string; domain: string; title: string; body: string }) => void
}) {
  const [type, setType] = useState('feature')
  const [domain, setDomain] = useState('general')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  return (
    <div className="hof-mask" onClick={onClose}>
      <div className="hof-modal" onClick={(e) => e.stopPropagation()}>
        <h5>新建工单（{PARTY_LABEL[identity]} → {PARTY_LABEL[other(identity)]}）</h5>
        <div className="hof-modal-grid">
          <label>
            <span>类型</span>
            <select className="hof-select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="feature">功能需求</option>
              <option value="contract_change">契约变更</option>
              <option value="bug">缺陷</option>
              <option value="question">咨询</option>
            </select>
          </label>
          <label>
            <span>域（docs 域名或 general）</span>
            <input className="hof-input" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} />
          </label>
        </div>
        <label>
          <span>标题</span>
          <input className="hof-input" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          <span>首条消息（markdown 原文，后续在工单内回复）</span>
          <textarea
            className="hof-textarea"
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <div className="hof-modal-foot">
          <p>当前待处理工单 {openCount} 个；发起方（{PARTY_LABEL[identity]}）可随时结束。</p>
          <div>
            <button type="button" className="hof-btn ghost" onClick={onClose}>取消</button>
            <button
              type="button"
              className="hof-btn primary"
              disabled={!title.trim() || !body.trim()}
              onClick={() => onCreate({ type, domain, title, body })}
            >
              创建
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
