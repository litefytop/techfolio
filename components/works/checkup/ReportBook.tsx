'use client'

// 体检报告册与「打印报告」弹层（公卫体检 Demo · 移植自 hip-client packages/public-health/src/checkup/print + chis/report）：
// - 左侧 SummaryEditor：手写体检总结（输入）或 AI 智能汇总（模拟流式对话 → 插入总结）
// - 右侧整册 A4 预览：封面 / 医院介绍 / 健康体检表 / 检验报告 / 彩色多普勒·心电图 / 体检总结 / 健康教育尾页
//   （尾页按册页奇偶补页，保证双面打印对齐；对照 hip-client counsel.tsx）
// - 顶栏：打印（累加打印计数）/ 关闭（保存体检总结）
// 纯前端 mock：不连院内服务、不真的调起 window.print；册页数据由 data.ts 生成。

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconFileText,
  IconHeartbeat,
  IconPlayerStop,
  IconPrinter,
  IconSend,
  IconSparkles,
  IconX,
} from '@tabler/icons-react'
import {
  CLINIC,
  CLINIC_ADDRESS,
  CLINIC_PHONE,
  DEFAULT_SUMMARY_INSTRUCTION,
  ageOf,
  buildAssays,
  buildMockSummaryReply,
  buildReport,
  collectAbnormalItems,
  optionLabel,
  type AbnormalItem,
  type AssayEntry,
  type ExamRecord,
  type ExamReportData,
  type Resident,
} from './data'
import { SummaryRichText } from './SummaryRichText'

/** A4 纸张像素尺寸（210×297mm @ 96dpi） */
const PAPER_W = 794
const PAPER_H = 1123

// ---------------------------------------------------------------------------
// 体检报告册各页（白纸黑字，镜像 hip-client chis/report）
// ---------------------------------------------------------------------------

function CoverPage({ resident, report }: { resident: Resident; report: ExamReportData }) {
  return (
    <div className="chk-cover">
      <h1 className="chk-cover-clinic">{CLINIC}</h1>
      <p className="chk-cover-title">健康体检报告</p>
      <div className="chk-cover-icon" aria-hidden="true">
        <IconHeartbeat size={108} stroke={1.1} />
      </div>
      <dl className="chk-cover-info">
        <div>
          <dt>姓　名</dt>
          <dd>{resident.name}</dd>
        </div>
        <div>
          <dt>身份证</dt>
          <dd className="chk-cover-id">{resident.idCard}</dd>
        </div>
        <div>
          <dt>手机号码</dt>
          <dd>{resident.mobile}</dd>
        </div>
        <div>
          <dt>体检日期</dt>
          <dd>{report.checkDate}</dd>
        </div>
      </dl>
      <div className="chk-cover-foot">
        <p>体检电话：{CLINIC_PHONE}</p>
        <p>体检地址：{CLINIC_ADDRESS}</p>
      </div>
    </div>
  )
}

function IntroPage() {
  return (
    <div className="chk-intro">
      <h2 className="chk-ph">医院介绍</h2>
      <p>
        {CLINIC}是一所集基本医疗、公共卫生、健康管理于一体的基层医疗卫生机构，承担辖区居民健康档案建立、健康教育、预防接种、老年人健康管理等国家基本公共卫生服务项目。
      </p>
      <p>
        中心设有全科门诊、检验科、医学影像科、预防保健科等科室，配备血细胞分析仪、全自动生化分析仪、彩色多普勒超声诊断仪、十二导联心电图机等设备，可规范开展 65 岁及以上老年人年度健康体检。
      </p>
      <p>
        年度健康体检包括生活方式和健康状况评估、体格检查、辅助检查（血常规、尿常规、肝功能、肾功能、空腹血糖、血脂、心电图、腹部彩超）及健康指导。体检结果由家庭医生团队解读并反馈，对发现异常的居民纳入随访管理。
      </p>
      <p>
        中心坚持「预防为主、防治结合」的服务理念，为辖区居民提供连续、综合、便捷的基本医疗和公共卫生服务。
      </p>
    </div>
  )
}

function CheckupTablePage({ resident, report }: { resident: Resident; report: ExamReportData }) {
  const R = report
  return (
    <div className="chk-ct-wrap">
      <h2 className="chk-ct-title">健康体检表</h2>
      <table className="chk-ct">
        <colgroup>
          <col style={{ width: '12%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '16%' }} />
          <col style={{ width: '15%' }} />
          <col style={{ width: '15%' }} />
        </colgroup>
        <tbody>
          <tr>
            <td className="is-b">姓　名</td>
            <td colSpan={2}>{resident.name}</td>
            <td className="is-b">编　号</td>
            <td colSpan={3}>{report.phyCode}</td>
          </tr>
          <tr>
            <td className="is-b">体检日期</td>
            <td colSpan={2}>{report.checkDate}</td>
            <td className="is-b">责任医生</td>
            <td colSpan={3}>{report.doctorName}</td>
          </tr>
          <tr>
            <td className="is-b" rowSpan={2}>内　容</td>
            <td className="is-b">检 查 项 目</td>
            <td className="is-b" colSpan={5}>检 查 结 果</td>
          </tr>
          <tr>
            <td>症　状</td>
            <td colSpan={5}>无症状</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={5}>一般状况</td>
            <td>体温</td>
            <td colSpan={2}>{R.temperature} ℃</td>
            <td>脉率</td>
            <td colSpan={2}>{R.pulse} 次/分</td>
          </tr>
          <tr>
            <td>呼吸频率</td>
            <td colSpan={2}>{R.breathe} 次/分</td>
            <td>血　压</td>
            <td colSpan={3}>右 {R.sbpR}/{R.dbpR} mmHg　左 {R.sbpL}/{R.dbpL} mmHg</td>
          </tr>
          <tr>
            <td>身　高</td>
            <td colSpan={2}>{R.height} cm</td>
            <td>体　重</td>
            <td colSpan={2}>{R.weight} kg</td>
          </tr>
          <tr>
            <td>腰　围</td>
            <td colSpan={2}>{R.waistline} cm</td>
            <td>体质指数（BMI）</td>
            <td colSpan={2}>{R.bmi.toFixed(1)}</td>
          </tr>
          <tr>
            <td>皮　肤</td>
            <td colSpan={2}>{optionLabel('skin', R.skin)}</td>
            <td>巩　膜</td>
            <td colSpan={2}>{optionLabel('sclera', R.sclera)}</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={2}>生活方式</td>
            <td>体育锻炼</td>
            <td colSpan={2}>每周 3 次以上</td>
            <td>饮食习惯</td>
            <td colSpan={2}>荤素均衡</td>
          </tr>
          <tr>
            <td>吸烟情况</td>
            <td colSpan={2}>不吸烟</td>
            <td>饮酒情况</td>
            <td colSpan={2}>不饮酒</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={4}>脏器功能</td>
            <td>口腔</td>
            <td colSpan={2}>未见异常</td>
            <td>听　力</td>
            <td colSpan={2}>{optionLabel('hearing', R.hearing)}</td>
          </tr>
          <tr>
            <td>左眼视力</td>
            <td colSpan={2}>{R.leftEye}</td>
            <td>右眼视力</td>
            <td colSpan={2}>{R.rightEye}</td>
          </tr>
          <tr>
            <td>矫正视力（左）</td>
            <td colSpan={2}>{R.recLeftEye}</td>
            <td>矫正视力（右）</td>
            <td colSpan={2}>{R.recRightEye}</td>
          </tr>
          <tr>
            <td>运动功能</td>
            <td colSpan={2}>正常</td>
            <td>下肢关节</td>
            <td colSpan={2}>未见异常</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={7}>查　体</td>
            <td>淋巴结</td>
            <td colSpan={2}>{optionLabel('lymphNode', R.lymphNode)}</td>
            <td>桶状胸</td>
            <td colSpan={2}>{optionLabel('barrelChest', R.barrelChest)}</td>
          </tr>
          <tr>
            <td>呼吸音</td>
            <td colSpan={2}>{optionLabel('breathSound', R.breathSound)}</td>
            <td>罗　音</td>
            <td colSpan={2}>{optionLabel('rales', R.rales)}</td>
          </tr>
          <tr>
            <td>心　率</td>
            <td colSpan={2}>{R.pulse} 次/分</td>
            <td>心　律</td>
            <td colSpan={2}>{optionLabel('heartRhythm', R.heartRhythm)}</td>
          </tr>
          <tr>
            <td>心脏杂音</td>
            <td colSpan={2}>{optionLabel('heartMurmur', R.heartMurmur)}</td>
            <td>压　痛</td>
            <td colSpan={2}>{optionLabel('tenderness', R.tenderness)}</td>
          </tr>
          <tr>
            <td>包　块</td>
            <td colSpan={2}>{optionLabel('mass', R.mass)}</td>
            <td>肝　大</td>
            <td colSpan={2}>{optionLabel('hepatomegaly', R.hepatomegaly)}</td>
          </tr>
          <tr>
            <td>脾　大</td>
            <td colSpan={2}>{optionLabel('splenomegaly', R.splenomegaly)}</td>
            <td>腹　水</td>
            <td colSpan={2}>{optionLabel('ascites', R.ascites)}</td>
          </tr>
          <tr>
            <td>下肢水肿</td>
            <td colSpan={2}>{optionLabel('legEdema', R.legEdema)}</td>
            <td>足背动脉搏动</td>
            <td colSpan={2}>{optionLabel('dorsalisPulse', R.dorsalisPulse)}</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={3}>辅助检查</td>
            <td>血常规</td>
            <td colSpan={2}>见检验报告单</td>
            <td>尿常规</td>
            <td colSpan={2}>见检验报告单</td>
          </tr>
          <tr>
            <td>空腹血糖</td>
            <td colSpan={2}>{R.fbs} mmol/L</td>
            <td>餐后随机血糖</td>
            <td colSpan={2}>{R.pbs ? `${R.pbs} mmol/L` : '—'}</td>
          </tr>
          <tr>
            <td>心电图</td>
            <td colSpan={2}>{R.ecgText || '未见明显异常'}</td>
            <td>腹部 B 超</td>
            <td colSpan={2}>{R.bText || '未见明显异常'}</td>
          </tr>

          <tr>
            <td className="chk-ct-vert" rowSpan={2}>健康指导</td>
            <td>健康评价</td>
            <td colSpan={5}>详见体检总结</td>
          </tr>
          <tr>
            <td>健康指导</td>
            <td colSpan={5}>详见健康教育处方</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function AssayPage({ entries, resident }: { entries: AssayEntry[]; resident: Resident }) {
  return (
    <div className="chk-assay">
      <h2 className="chk-ph">检验报告单（体检）</h2>
      <p className="chk-assay-meta">
        {CLINIC}　{resident.name}　{resident.sex}　{ageOf(resident)} 岁
      </p>
      {entries.map((entry) => (
        <section key={entry.category} className="chk-assay-block">
          <h3>{entry.title}</h3>
          <div className="chk-assay-grid">
            {[0, 1].map((col) => (
              <div key={col} className="chk-assay-col">
                {entry.items
                  .filter((_, i) => i % 2 === col)
                  .map((item) => (
                    <div key={item.code} className="chk-assay-row">
                      <span className="chk-assay-name">{item.name}</span>
                      <span className={item.hint ? 'chk-assay-val is-abn' : 'chk-assay-val'}>
                        {item.value}
                        {item.hint ? ` ${item.hint === 'H' ? '↑' : '↓'}` : ''}
                      </span>
                      <span className="chk-assay-ref">{item.ref}</span>
                    </div>
                  ))}
              </div>
            ))}
          </div>
          <p className="chk-assay-foot">
            采集者：{entry.collector}　采样时间：{entry.observedTime}　审核医生：{entry.reviewDoctor}
          </p>
        </section>
      ))}
    </div>
  )
}

function AuxPage({ kind }: { kind: 'us' | 'ecg' }) {
  return (
    <div className="chk-aux">
      <h2 className="chk-ph">{kind === 'us' ? '彩色多普勒检查' : '心电图检查'}</h2>
      <div className="chk-dash">{kind === 'us' ? '彩色多普勒检查报告粘贴处' : '心电图检查报告粘贴处'}</div>
    </div>
  )
}

function SummaryPage({ summary }: { summary: string }) {
  return (
    <div className="chk-summary-page">
      <h2 className="chk-ph">体检总结</h2>
      {summary.trim() ? (
        <SummaryRichText text={summary} className="chk-summary-paper" />
      ) : (
        <p className="chk-summary-empty">在左侧「输入」或「智能汇总」中填写体检总结，保存后此处实时显示。</p>
      )}
    </div>
  )
}

function CounselPage({ variant }: { variant: number }) {
  return (
    <div className="chk-edu">
      <h2 className="chk-ph">健康教育</h2>
      {variant === 1 ? (
        <>
          <h3>健康生活方式核心信息</h3>
          <p>1. 合理膳食：食物多样，谷类为主；多吃蔬菜、水果和薯类；每天吃奶类、大豆或其制品；常吃适量的鱼、禽、蛋和瘦肉；减少烹调油用量，吃清淡少盐膳食。</p>
          <p>2. 适量运动：动则有益，贵在坚持。老年人可选择快走、太极拳、广场舞等中等强度运动，每周累计不少于 150 分钟，运动时注意防跌倒。</p>
          <p>3. 戒烟限酒：吸烟有害健康，戒烟越早越好；饮酒应限量，不宜空腹饮酒。</p>
          <p>4. 心理平衡：保持乐观、开朗的生活态度，多与家人朋友交流，遇到情绪困扰及时寻求帮助。</p>
          <h3>健康体检小贴士</h3>
          <p>体检前一天清淡饮食、避免饮酒和剧烈运动；体检当天早晨空腹，按预约时间携带身份证前往；如有高血压等慢性病，请按医嘱照常服药并用少量清水送服。</p>
        </>
      ) : variant === 2 ? (
        <>
          <h3>高血压患者自我管理</h3>
          <p>1. 坚持按医嘱规律服药，不要自行停药或增减药量。</p>
          <p>2. 定期测量血压并记录，血压控制目标一般为 140/90 mmHg 以下（高龄老人遵医嘱个体化）。</p>
          <p>3. 减少钠盐摄入，每日食盐不超过 5 g；控制体重，戒烟限酒，保持情绪稳定。</p>
          <p>4. 如出现头痛、头晕、胸闷、视物模糊等不适，请及时就诊。</p>
          <h3>糖尿病患者自我管理</h3>
          <p>1. 控制饮食总热量，定时定量进餐，少食含糖食物。</p>
          <p>2. 按医嘱用药，定期监测空腹血糖及餐后 2 小时血糖。</p>
          <p>3. 每天检查双足皮肤，穿合脚的鞋袜，预防糖尿病足。</p>
        </>
      ) : (
        <>
          <h3>血脂异常与超重肥胖的干预</h3>
          <p>1. 低脂饮食：减少动物内脏、肥肉、油炸食品的摄入，烹调以蒸、煮、炖为主。</p>
          <p>2. 增加膳食纤维：多吃新鲜蔬菜、水果、粗粮和豆类。</p>
          <p>3. 规律运动：每周至少 5 天、每天 30 分钟中等强度有氧运动，循序渐进减轻体重。</p>
          <p>4. 定期复查：建议 3-6 个月复查血脂、血糖，必要时到上级医院进一步评估。</p>
          <h3>家庭医生签约服务</h3>
          <p>如有健康问题，请联系您的家庭医生或到{CLINIC}全科门诊咨询，我们将为您提供连续、综合的健康管理服务。</p>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// 左侧：体检总结编辑（输入 / 智能汇总）
// ---------------------------------------------------------------------------

interface ChatMsg {
  id: number
  role: 'user' | 'assistant'
  content: string
  done: boolean
}

function SummaryEditor({
  resident,
  report,
  abnormal,
  summary,
  onSummaryChange,
  onSave,
  onLocateSummary,
  showToast,
}: {
  resident: Resident
  report: ExamReportData
  abnormal: AbnormalItem[]
  summary: string
  onSummaryChange: (text: string) => void
  onSave: (text: string, toastText?: string) => void
  onLocateSummary: () => void
  showToast: (text: string) => void
}) {
  const [tab, setTab] = useState<'input' | 'ai'>('input')
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [instruction, setInstruction] = useState(DEFAULT_SUMMARY_INSTRUCTION)
  const [generating, setGenerating] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const msgIdRef = useRef(1)
  const streamRef = useRef<{ id: number; text: string; pos: number; timer: number } | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, generating])

  useEffect(() => {
    if (!generating) return
    const timer = window.setInterval(() => setElapsed((v) => v + 1), 1000)
    return () => window.clearInterval(timer)
  }, [generating])

  useEffect(
    () => () => {
      if (streamRef.current) window.clearInterval(streamRef.current.timer)
    },
    [],
  )

  const stopGenerating = (keepPartial: boolean) => {
    const s = streamRef.current
    if (!s) return
    window.clearInterval(s.timer)
    streamRef.current = null
    setGenerating(false)
    const partial = s.text.slice(0, s.pos)
    setMessages((prev) => prev.map((m) => (m.id === s.id ? { ...m, content: partial, done: true } : m)))
    if (keepPartial) showToast('已停止生成，已生成的部分内容保留在上方。')
  }

  const send = () => {
    if (generating) {
      stopGenerating(true)
      return
    }
    const raw = instruction.trim()
    if (!raw) return
    const extra = raw === DEFAULT_SUMMARY_INSTRUCTION ? '' : raw
    const reply = buildMockSummaryReply({ resident, report, abnormal, extra, draft: summary.trim() })
    const userId = msgIdRef.current++
    const aiId = msgIdRef.current++
    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', content: raw, done: true },
      { id: aiId, role: 'assistant', content: '', done: false },
    ])
    setInstruction('')
    setGenerating(true)
    setElapsed(0)
    const started = { id: aiId, text: reply, pos: 0, timer: 0 }
    started.timer = window.setInterval(() => {
      started.pos += 8
      const partial = reply.slice(0, started.pos)
      const finished = started.pos >= reply.length
      setMessages((prev) => prev.map((m) => (m.id === started.id ? { ...m, content: partial, done: finished } : m)))
      if (finished) {
        window.clearInterval(started.timer)
        if (streamRef.current === started) streamRef.current = null
        setGenerating(false)
        showToast('AI 体检总结已生成，可点击「插入总结」写入总结栏。')
      }
    }, 30)
    streamRef.current = started
  }

  const insert = (text: string) => {
    onSummaryChange(text)
    onSave(text, '已插入体检总结，右侧体检总结页已更新。')
    onLocateSummary()
  }

  return (
    <div className="chk-summary">
      <div className="chk-summary-tabs" role="tablist" aria-label="体检总结编辑方式">
        <button type="button" role="tab" aria-selected={tab === 'input'} className={tab === 'input' ? 'is-on' : ''} onClick={() => setTab('input')}>
          输入
        </button>
        <button type="button" role="tab" aria-selected={tab === 'ai'} className={tab === 'ai' ? 'is-on' : ''} onClick={() => setTab('ai')}>
          智能汇总
        </button>
      </div>

      {tab === 'input' ? (
        <div className="chk-summary-pane">
          <p className="chk-pane-hint">手动书写体检总结；本次异常结果 {abnormal.length} 项，可对照下方书写。</p>
          <div className="chk-abn-list">
            {abnormal.length === 0 ? (
              <span className="hip-dim">本次体检未见明显异常。</span>
            ) : (
              abnormal.map((a, i) => (
                <span key={i} className="chk-abn-chip">
                  {a.itemName}：{a.resultValue}
                </span>
              ))
            )}
          </div>
          <textarea
            className="hip-tarea chk-summary-input"
            value={summary}
            placeholder="在此输入体检总结…"
            onChange={(e) => onSummaryChange(e.target.value)}
          />
          <div className="chk-summary-actions">
            <button type="button" className="hip-btn ghost sm" onClick={() => onSummaryChange('')}>
              清空
            </button>
            <button type="button" className="hip-btn sm" onClick={() => onSave(summary, '体检总结已保存，右侧体检总结页已更新。')}>
              <IconCheck size={13} />
              确定
            </button>
          </div>
        </div>
      ) : (
        <div className="chk-summary-pane">
          <div className="chk-chat">
            {messages.length === 0 && (
              <p className="chk-chat-empty">
                说明：将依据本次体检的异常结果（{abnormal.length} 项）生成体检总结；在下方输入补充要求后发送，或直接发送默认指令。
              </p>
            )}
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="chk-chat-user">
                  {m.content}
                </div>
              ) : (
                <div key={m.id} className="chk-chat-ai">
                  {!m.done && !m.content && (
                    <span className="hip-dim">{generating ? `正在生成… 已用时 ${elapsed} 秒` : '正在生成…'}</span>
                  )}
                  {m.content && <SummaryRichText text={m.content} />}
                  {m.done && m.content && (
                    <div className="chk-chat-tools">
                      <button type="button" className="hip-linkbtn" onClick={() => insert(m.content)}>
                        <IconFileText size={13} />
                        插入总结
                      </button>
                    </div>
                  )}
                </div>
              ),
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="chk-composer">
            <textarea
              className="hip-tarea chk-composer-input"
              rows={3}
              value={instruction}
              disabled={generating}
              placeholder="输入体检总结要求…"
              onChange={(e) => setInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <div className="chk-composer-foot">
              <span className="chk-modelchip">
                <IconSparkles size={12} />
                演示模型 · 本地模拟
              </span>
              {generating ? (
                <button type="button" className="hip-btn sm ghost" onClick={() => stopGenerating(true)}>
                  <IconPlayerStop size={13} />
                  停止生成
                </button>
              ) : (
                <button type="button" className="hip-btn sm" disabled={!instruction.trim()} onClick={send}>
                  <IconSend size={13} />
                  发送
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// 打印报告弹层：左栏总结编辑 + 右栏整册预览
// ---------------------------------------------------------------------------

export interface ExamPrintDialogProps {
  record: ExamRecord
  resident: Resident
  onClose: () => void
  /** 点「打印」：列表打印计数 +1 */
  onPrinted: () => void
  /** 保存体检总结（写回体检记录） */
  onSaveSummary: (text: string) => void
  showToast: (text: string) => void
}

export function ExamPrintDialog({ record, resident, onClose, onPrinted, onSaveSummary, showToast }: ExamPrintDialogProps) {
  const [summary, setSummary] = useState(record.summary ?? '')
  const savedRef = useRef((record.summary ?? '').trim())
  const [pageIndex, setPageIndex] = useState(0)
  const [scale, setScale] = useState(0.56)
  const viewportRef = useRef<HTMLDivElement>(null)

  const report = useMemo(() => buildReport(record, resident), [record, resident])
  const assays = useMemo(() => (record.hasLis ? buildAssays(record) : []), [record])
  const abnormal = useMemo(() => collectAbnormalItems(report, assays), [report, assays])

  const pages = useMemo(() => {
    const list: { key: string; node: ReactNode }[] = [
      { key: 'cover', node: <CoverPage resident={resident} report={report} /> },
      { key: 'intro', node: <IntroPage /> },
      { key: 'table', node: <CheckupTablePage resident={resident} report={report} /> },
    ]
    if (assays.length > 0) {
      const hm = assays.filter((a) => a.category === 'HM')
      const rest = assays.filter((a) => a.category !== 'HM')
      if (hm.length) list.push({ key: 'assay-hm', node: <AssayPage entries={hm} resident={resident} /> })
      if (rest.length) list.push({ key: 'assay-other', node: <AssayPage entries={rest} resident={resident} /> })
    }
    list.push({ key: 'us', node: <AuxPage kind="us" /> })
    list.push({ key: 'ecg', node: <AuxPage kind="ecg" /> })
    list.push({ key: 'summary', node: <SummaryPage summary={summary} /> })
    // 尾页按册页奇偶补页（偶数页补两页 / 奇数页补一页），保证双面打印对齐
    if (list.length % 2 === 0) {
      list.push({ key: 'edu-2', node: <CounselPage variant={2} /> })
      list.push({ key: 'edu-3', node: <CounselPage variant={3} /> })
    } else {
      list.push({ key: 'edu-1', node: <CounselPage variant={1} /> })
    }
    return list
  }, [resident, report, assays, summary])

  const safeIndex = Math.min(pageIndex, pages.length - 1)
  const summaryIndex = pages.findIndex((p) => p.key === 'summary')

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth - 32
      const h = el.clientHeight - 32
      setScale(Math.max(0.2, Math.min(1, w / PAPER_W, h / PAPER_H)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const saveSummary = (text: string, toastText?: string) => {
    const content = text.trim()
    if (content !== savedRef.current) {
      savedRef.current = content
      onSaveSummary(content)
    }
    if (toastText) showToast(toastText)
  }

  const handlePrint = () => {
    saveSummary(summary)
    onPrinted()
    showToast(`已发送到打印队列：${resident.name} 体检报告（共 ${pages.length} 页），打印计数已 +1。`)
  }

  const handleClose = () => {
    saveSummary(summary)
    onClose()
  }

  return (
    <div className="chk-print-root" role="dialog" aria-modal="true" aria-label={`体检报告 · ${resident.name}`}>
      <div className="chk-print-head">
        <div className="chk-print-title">
          <h4>体检报告 · {resident.name}</h4>
          <span className="hip-dim">
            {resident.sex} · {ageOf(resident)} 岁 · {resident.idCard} · 体检编码 {record.healthCheck ?? '—'}
          </span>
        </div>
        <div className="chk-print-actions">
          <button type="button" className="hip-btn sm" onClick={handlePrint}>
            <IconPrinter size={14} />
            打印
          </button>
          <button type="button" className="hip-btn ghost sm" onClick={handleClose}>
            <IconX size={14} />
            关闭
          </button>
        </div>
      </div>
      <div className="chk-print-body">
        <SummaryEditor
          resident={resident}
          report={report}
          abnormal={abnormal}
          summary={summary}
          onSummaryChange={setSummary}
          onSave={saveSummary}
          onLocateSummary={() => {
            if (summaryIndex >= 0) setPageIndex(summaryIndex)
          }}
          showToast={showToast}
        />
        <div className="chk-previewcol">
          <div className="chk-pagerbar">
            <button type="button" className="hip-btn ghost sm" disabled={safeIndex <= 0} onClick={() => setPageIndex(safeIndex - 1)}>
              <IconChevronLeft size={14} />
              上一页
            </button>
            <span>
              第 {safeIndex + 1} / {pages.length} 页
            </span>
            <button
              type="button"
              className="hip-btn ghost sm"
              disabled={safeIndex >= pages.length - 1}
              onClick={() => setPageIndex(safeIndex + 1)}
            >
              下一页
              <IconChevronRight size={14} />
            </button>
            <button
              type="button"
              className="hip-btn ghost sm"
              disabled={summaryIndex < 0}
              onClick={() => {
                if (summaryIndex >= 0) setPageIndex(summaryIndex)
              }}
            >
              <IconFileText size={13} />
              体检总结页
            </button>
          </div>
          <div className="chk-viewport" ref={viewportRef}>
            <div
              className="chk-paper-frame"
              style={{ width: Math.round(PAPER_W * scale), height: Math.round(PAPER_H * scale) }}
            >
              <div className="chk-paper" style={{ width: PAPER_W, height: PAPER_H, transform: `scale(${scale})` }}>
                {pages[safeIndex]?.node}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}