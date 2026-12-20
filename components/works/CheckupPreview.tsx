'use client'

// 公卫体检工作站 Demo（作品详情浮层「在线演示」tab · 体检中心）：
// 把 hip-client 的公卫体检模块（packages/public-health：checkup + chis + stats）移植为可交互 Web demo，
// 逐屏镜像真实客户端公卫模式的侧栏与工作流：
//   通知（未体检名单 → 勾选登记当天日期 / 从 HIS 同步名单）
//   → 关联报告（已登记待关联 → 选 HIS 体检报告回写体检编码并同步快照 / 取消登记回通知）
//   → 打印报告（已关联列表 → 整册预览打印：封面 / 医院介绍 / 健康体检表 / 检验报告 / 彩超·心电图 / 体检总结 / 健康教育尾页；
//     左栏手写或 AI 生成总结；打印累加计数 / 取消关联回关联报告）
//   → 体检历史（按天汇总各村人数：列表 / 图表）
//   → 统计报表（体检趋势 · 结构分析 · AI 年度分析对话与图表内联）。
// 三个体检分区以「服务端体检记录表」为黑板接力（check_date → health_check → summary / print_count），本 demo 用 records state 模拟。
// 纯前端 mock：不连院内服务；居民、身份证号、报告与机构均为编造的泛化样例（见 checkup/data.ts）。

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  IconBell,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconCircleOff,
  IconCloudUpload,
  IconFileSymlink,
  IconHistory,
  IconLink,
  IconPrinter,
  IconRefresh,
  IconX,
} from '@tabler/icons-react'
import {
  HipEmptyRow,
  HipHead,
  HipModal,
  HipPager,
  HipShell,
  useHipToast,
  type HipNavGroup,
} from './hip-ui'
import {
  DEMO_NOW_STAMP,
  DEMO_TODAY,
  DEMO_YEAR,
  INITIAL_RECORDS,
  INITIAL_RESIDENTS,
  REGIONS,
  SYNC_POOL,
  dayKeyOf,
  dayLabelOf,
  hisReportsOf,
  regionLabel,
  regionLabelOrCode,
  type ExamRecord,
  type Resident,
} from './checkup/data'
import { ExamPrintDialog } from './checkup/ReportBook'
import { Donut, StatsView } from './checkup/StatsView'

// ---------------------------------------------------------------------------
// 公共类型 / 常量
// ---------------------------------------------------------------------------

type CheckupView = 'notice' | 'match' | 'print' | 'history' | 'stats'

interface RecordItem {
  record: ExamRecord
  resident: Resident
}

const CURRENT_USER = { name: '陈医生', role: '公卫科 · 执业医师' }

const NAV_GROUPS: HipNavGroup[] = [
  {
    label: '健康体检',
    items: [
      { key: 'notice', label: '通知', icon: <IconBell size={15} /> },
      { key: 'match', label: '关联报告', icon: <IconFileSymlink size={15} /> },
      { key: 'print', label: '打印报告', icon: <IconPrinter size={15} /> },
      { key: 'history', label: '体检历史', icon: <IconHistory size={15} /> },
    ],
  },
  {
    label: '公共卫生服务',
    items: [{ key: 'stats', label: '统计报表', icon: <IconChartBar size={15} /> }],
  },
]

const YEAR_OPTIONS = [DEMO_YEAR, DEMO_YEAR - 1, DEMO_YEAR - 2]
const MAX_SEED_RECORD_ID = INITIAL_RECORDS.reduce((m, r) => Math.max(m, r.id), 0)

// ---------------------------------------------------------------------------
// 通知：未体检名单 → 勾选登记当天日期 / 从 HIS 同步名单
// ---------------------------------------------------------------------------

function SyncDialog({
  open,
  pool,
  onSync,
  onClose,
}: {
  open: boolean
  pool: Resident[]
  onSync: (list: Resident[], scope: string) => void
  onClose: () => void
}) {
  const [regionCode, setRegionCode] = useState('')
  const [idCard, setIdCard] = useState('')
  useEffect(() => {
    if (open) {
      setRegionCode('')
      setIdCard('')
    }
  }, [open])
  if (!open) return null
  const poolCount = (code: string) => pool.filter((r) => r.regionCode === code).length
  return (
    <HipModal title="同步体检名单" onClose={onClose} width={470}>
      <div className="hip-modal-body chk-sync">
        <section className="chk-sync-block">
          <h6>按村同步</h6>
          <p className="hip-dim">到 HIS 公共卫生服务系统，按所属区域把「未体检名单」一次性同步到体检列表。</p>
          <div className="chk-sync-row">
            <select
              className="hip-input"
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value)}
              aria-label="选择要同步的村"
            >
              <option value="">请选择村</option>
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}（待同步 {poolCount(r.code)} 人）
                </option>
              ))}
            </select>
            <button
              type="button"
              className="hip-btn"
              disabled={!regionCode}
              onClick={() => onSync(pool.filter((r) => r.regionCode === regionCode), `「${regionLabel(regionCode) ?? ''}」`)}
            >
              <IconCloudUpload size={14} />
              同步
            </button>
          </div>
        </section>
        <section className="chk-sync-block">
          <h6>按身份证同步</h6>
          <p className="hip-dim">在 HIS 公共卫生服务系统，按身份证号同步一条未体检名单；支持直接粘贴身份证号。</p>
          <div className="chk-sync-row">
            <input
              className="hip-input hip-mono"
              value={idCard}
              placeholder="输入或粘贴身份证号"
              onChange={(e) => setIdCard(e.target.value)}
              aria-label="身份证号"
            />
            <button
              type="button"
              className="hip-btn"
              disabled={!idCard.trim()}
              onClick={() => onSync(pool.filter((r) => r.idCard === idCard.trim()), '该身份证')}
            >
              <IconCloudUpload size={14} />
              同步
            </button>
          </div>
        </section>
        <p className="hip-dim">提示：这是演示，同步结果只写入本页状态；可同步的样例名单还有 {pool.length} 人。</p>
      </div>
    </HipModal>
  )
}

function NoticeView({
  rows,
  pool,
  onRegister,
  onSync,
}: {
  rows: Resident[]
  pool: Resident[]
  onRegister: (phrIds: string[]) => void
  onSync: (list: Resident[], scope: string) => void
}) {
  const [nameQuery, setNameQuery] = useState('')
  const [idQuery, setIdQuery] = useState('')
  const [regionCode, setRegionCode] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [syncOpen, setSyncOpen] = useState(false)

  // 名单变化（登记 / 同步）后，把已不在名单里的勾选清掉
  useEffect(() => {
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => rows.some((r) => r.phrId === id)))
      return next.size === prev.size ? prev : next
    })
  }, [rows])

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (nameQuery.trim() && !r.name.includes(nameQuery.trim())) return false
        if (idQuery.trim() && !r.idCard.includes(idQuery.trim())) return false
        if (regionCode && r.regionCode !== regionCode) return false
        return true
      }),
    [rows, nameQuery, idQuery, regionCode],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const pageIds = pageRows.map((r) => r.phrId)
  const allChecked = pageIds.length > 0 && pageIds.every((id) => selected.has(id))

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (allChecked) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <>
      <HipHead
        icon={<IconBell size={16} />}
        title="健康体检 · 通知"
        sub="展示从 HIS 同步的未体检居民名单：勾选居民后点「通知登记」，直接为所选居民登记当天日期；之后在「关联报告」中逐人关联 HIS 体检报告。"
      />
      <div className="hip-filter chk-filter">
        <label className="hip-field chk-fw-sm">
          <span>姓名</span>
          <input
            className="hip-input"
            value={nameQuery}
            placeholder="输入姓名"
            onChange={(e) => {
              setNameQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>身份证号</span>
          <input
            className="hip-input"
            value={idQuery}
            placeholder="输入身份证号"
            onChange={(e) => {
              setIdQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>所属网格</span>
          <select
            className="hip-input"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value)
              setPage(1)
            }}
          >
            <option value="">全部</option>
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <div className="chk-filter-end">
          <button type="button" className="hip-btn ghost" onClick={() => setSyncOpen(true)}>
            <IconCloudUpload size={14} />
            同步数据
          </button>
          <button
            type="button"
            className="hip-btn"
            disabled={selected.size === 0}
            onClick={() => {
              onRegister([...selected])
              setSelected(new Set())
            }}
          >
            <IconCheck size={14} />
            通知登记{selected.size > 0 ? `（${selected.size}）` : ''}
          </button>
        </div>
      </div>

      <div className="hip-tablewrap">
        <table className="hip-table chk-table">
          <thead>
            <tr>
              <th className="chk-col-check">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="全选本页" />
              </th>
              <th>姓名</th>
              <th>身份证号</th>
              <th>本人电话</th>
              <th>联系人电话</th>
              <th>网格地址</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <HipEmptyRow colSpan={6}>
                {rows.length === 0 ? '未体检名单为空：所有在管居民均已完成登记或体检。' : '没有符合筛选条件的居民。'}
              </HipEmptyRow>
            ) : (
              pageRows.map((r) => (
                <tr
                  key={r.phrId}
                  className={selected.has(r.phrId) ? 'is-picked' : undefined}
                  onClick={() => toggleOne(r.phrId)}
                >
                  <td className="chk-col-check">
                    <input
                      type="checkbox"
                      checked={selected.has(r.phrId)}
                      onChange={() => toggleOne(r.phrId)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`选择 ${r.name}`}
                    />
                  </td>
                  <td>
                    <span className="hip-name">{r.name}</span>
                  </td>
                  <td className="hip-mono">{r.idCard}</td>
                  <td className="hip-num">{r.mobile}</td>
                  <td className="hip-num">{r.contactPhone}</td>
                  <td>{regionLabelOrCode(r.regionCode)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <HipPager
        page={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`已选 ${selected.size} 条 · 共 ${filtered.length} 条`}
        onPage={setPage}
        onSize={(n) => {
          setPageSize(n)
          setPage(1)
        }}
      />

      <SyncDialog open={syncOpen} pool={pool} onSync={onSync} onClose={() => setSyncOpen(false)} />
    </>
  )
}

// ---------------------------------------------------------------------------
// 关联报告：已登记待关联 → 右侧抽屉选 HIS 体检报告 / 取消登记
// ---------------------------------------------------------------------------

function LinkDrawer({
  item,
  onLink,
  onClose,
}: {
  item: RecordItem
  onLink: (code: string) => void
  onClose: () => void
}) {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 320)
    return () => window.clearTimeout(t)
  }, [])
  const reports = useMemo(() => hisReportsOf(item.record, item.resident), [item])
  return (
    <div className="chk-drawer-root" onClick={onClose}>
      <aside
        className="chk-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="关联 HIS 体检报告"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="chk-drawer-head">
          <div>
            <h4>关联 HIS 体检报告</h4>
            <p>
              {item.resident.name} · {item.resident.idCard}
            </p>
          </div>
          <button type="button" className="hip-x" onClick={onClose} aria-label="关闭">
            <IconX size={15} />
          </button>
        </div>
        <div className="chk-drawer-body">
          {loading ? (
            <p className="chk-drawer-loading">正在查询该居民的 HIS 体检报告…</p>
          ) : (
            reports.map((rep) => (
              <button key={rep.healthCheck} type="button" className="chk-lb-item" onClick={() => onLink(rep.healthCheck)}>
                <span className="hip-mono chk-lb-code">{rep.healthCheck}</span>
                <span className="chk-lb-sub">
                  {rep.personName} · {rep.birthday} · {regionLabelOrCode(rep.regionCode)}
                </span>
              </button>
            ))
          )}
        </div>
        <p className="chk-drawer-hint">
          点击列表项完成关联：回写体检编码并同步体检快照，该居民随即出现在「打印报告」。
        </p>
      </aside>
    </div>
  )
}

function MatchView({
  items,
  onLink,
  onUnregister,
}: {
  items: RecordItem[]
  onLink: (recordId: number, healthCheck: string) => void
  onUnregister: (recordId: number) => void
}) {
  const [nameQuery, setNameQuery] = useState('')
  const [idQuery, setIdQuery] = useState('')
  const [regionCode, setRegionCode] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [linking, setLinking] = useState<RecordItem | null>(null)

  const filtered = useMemo(
    () =>
      items.filter(({ resident }) => {
        if (nameQuery.trim() && !resident.name.includes(nameQuery.trim())) return false
        if (idQuery.trim() && !resident.idCard.includes(idQuery.trim())) return false
        if (regionCode && resident.regionCode !== regionCode) return false
        return true
      }),
    [items, nameQuery, idQuery, regionCode],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  return (
    <>
      <HipHead
        icon={<IconFileSymlink size={16} />}
        title="健康体检 · 关联报告"
        sub="展示已记录体检日期、尚未关联 HIS 报告的居民：点「关联」从右侧抽屉选一份 HIS 体检报告完成回写；「取消登记」会作废体检记录并把居民退回通知名单。"
      />
      <div className="hip-filter chk-filter">
        <label className="hip-field chk-fw-sm">
          <span>姓名</span>
          <input
            className="hip-input"
            value={nameQuery}
            placeholder="输入姓名"
            onChange={(e) => {
              setNameQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>身份证号</span>
          <input
            className="hip-input"
            value={idQuery}
            placeholder="输入身份证号"
            onChange={(e) => {
              setIdQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>所属网格</span>
          <select
            className="hip-input"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value)
              setPage(1)
            }}
          >
            <option value="">全部</option>
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="hip-tablewrap">
        <table className="hip-table chk-table">
          <thead>
            <tr>
              <th>姓名</th>
              <th>性别</th>
              <th>身份证号</th>
              <th>所属区域</th>
              <th>体检日期</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <HipEmptyRow colSpan={6}>
                {items.length === 0
                  ? '没有待关联的体检记录：可到「通知」勾选居民做通知登记。'
                  : '没有符合筛选条件的居民。'}
              </HipEmptyRow>
            ) : (
              pageRows.map((item) => (
                <tr key={item.record.id}>
                  <td>
                    <span className="hip-name">{item.resident.name}</span>
                  </td>
                  <td>{item.resident.sex}</td>
                  <td className="hip-mono">{item.resident.idCard}</td>
                  <td>{regionLabelOrCode(item.resident.regionCode)}</td>
                  <td>{dayKeyOf(item.record.checkDate)}</td>
                  <td>
                    <div className="hip-rowact">
                      <button type="button" className="hip-linkbtn" onClick={() => setLinking(item)}>
                        <IconLink size={13} />
                        关联
                      </button>
                      <button
                        type="button"
                        className="hip-linkbtn danger"
                        onClick={() => onUnregister(item.record.id)}
                      >
                        <IconCircleOff size={13} />
                        取消登记
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <HipPager
        page={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${filtered.length} 条待关联`}
        onPage={setPage}
        onSize={(n) => {
          setPageSize(n)
          setPage(1)
        }}
      />

      {linking && (
        <LinkDrawer
          item={linking}
          onLink={(code) => {
            onLink(linking.record.id, code)
            setLinking(null)
          }}
          onClose={() => setLinking(null)}
        />
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// 打印报告：已关联列表 → 整册预览打印 / 取消关联
// ---------------------------------------------------------------------------

const PRINT_COLUMN_OPTIONS = [
  { key: 'patient_name', label: '姓名' },
  { key: 'id_card', label: '身份证号' },
  { key: 'region_code', label: '所属区域' },
  { key: 'check_date', label: '体检日期' },
  { key: 'health_check', label: '体检编码' },
  { key: 'print_count', label: '已打印' },
] as const

type PrintSortKey = 'patient_name' | 'id_card' | 'check_date' | 'print_count'

function PrintView({
  items,
  onPrint,
  onUnlink,
}: {
  items: RecordItem[]
  onPrint: (recordId: number) => void
  onUnlink: (recordId: number) => void
}) {
  const [nameQuery, setNameQuery] = useState('')
  const [idQuery, setIdQuery] = useState('')
  const [regionCode, setRegionCode] = useState('')
  const [cols, setCols] = useState<Set<string>>(() => new Set(PRINT_COLUMN_OPTIONS.map((c) => c.key)))
  const [colOpen, setColOpen] = useState(false)
  const [sort, setSort] = useState<{ key: PrintSortKey; dir: 'asc' | 'desc' } | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [unlinkTarget, setUnlinkTarget] = useState<RecordItem | null>(null)

  const filtered = useMemo(() => {
    const list = items.filter(({ resident }) => {
      if (nameQuery.trim() && !resident.name.includes(nameQuery.trim())) return false
      if (idQuery.trim() && !resident.idCard.includes(idQuery.trim())) return false
      if (regionCode && resident.regionCode !== regionCode) return false
      return true
    })
    if (!sort) return list
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      switch (sort.key) {
        case 'patient_name':
          return a.resident.name.localeCompare(b.resident.name, 'zh-Hans-CN') * dir
        case 'id_card':
          return a.resident.idCard.localeCompare(b.resident.idCard) * dir
        case 'check_date':
          return ((a.record.checkDate ?? 0) - (b.record.checkDate ?? 0)) * dir
        default:
          return (a.record.printCount - b.record.printCount) * dir
      }
    })
  }, [items, nameQuery, idQuery, regionCode, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const allCols = cols.size === PRINT_COLUMN_OPTIONS.length

  const toggleSort = (key: PrintSortKey) => {
    setSort((prev) => {
      if (prev?.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null
    })
    setPage(1)
  }

  const toggleAllCols = () =>
    setCols(allCols ? new Set<string>() : new Set<string>(PRINT_COLUMN_OPTIONS.map((c) => c.key)))

  const toggleCol = (key: string) =>
    setCols((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const sortHead = (key: PrintSortKey, label: string) => (
    <th className="chk-sortable" onClick={() => toggleSort(key)} title="点击排序">
      {label}
      <i className="chk-sort-ind">{sort?.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</i>
    </th>
  )

  return (
    <>
      <HipHead
        icon={<IconPrinter size={16} />}
        title="健康体检 · 打印报告"
        sub="展示已关联 HIS 体检报告的居民：点开「打印」进入整册预览——左侧手写体检总结或让 AI 生成，翻到体检总结页可核对；点「打印」累加打印计数。"
      />
      <div className="hip-filter chk-filter">
        <label className="hip-field chk-fw-sm">
          <span>姓名</span>
          <input
            className="hip-input"
            value={nameQuery}
            placeholder="输入姓名"
            onChange={(e) => {
              setNameQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>身份证号</span>
          <input
            className="hip-input"
            value={idQuery}
            placeholder="输入身份证号"
            onChange={(e) => {
              setIdQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="hip-field chk-fw-md">
          <span>所属网格</span>
          <select
            className="hip-input"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value)
              setPage(1)
            }}
          >
            <option value="">全部</option>
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <div className="hip-field chk-fw-lg">
          <span>选择显示列</span>
          <div className="chk-mselect">
            <button
              type="button"
              className="hip-input chk-mselect-btn"
              aria-expanded={colOpen}
              onClick={() => setColOpen((v) => !v)}
            >
              <span>
                已选 {cols.size}/{PRINT_COLUMN_OPTIONS.length} 列
              </span>
              <IconChevronDown size={13} />
            </button>
            {colOpen && (
              <>
                <button
                  type="button"
                  className="chk-mselect-backdrop"
                  aria-label="关闭列选择"
                  onClick={() => setColOpen(false)}
                />
                <div className="chk-mselect-menu" role="group" aria-label="选择显示列">
                  <label className="chk-mselect-all">
                    <input type="checkbox" checked={allCols} onChange={toggleAllCols} />
                    全选
                  </label>
                  {PRINT_COLUMN_OPTIONS.map((c) => (
                    <label key={c.key} className="chk-mselect-item">
                      <input type="checkbox" checked={cols.has(c.key)} onChange={() => toggleCol(c.key)} />
                      {c.label}
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="hip-tablewrap">
        <table className="hip-table chk-table">
          <thead>
            <tr>
              {cols.has('patient_name') && sortHead('patient_name', '姓名')}
              {cols.has('id_card') && sortHead('id_card', '身份证号')}
              {cols.has('region_code') && <th>所属区域</th>}
              {cols.has('check_date') && sortHead('check_date', '体检日期')}
              {cols.has('health_check') && <th>体检编码</th>}
              {cols.has('print_count') && sortHead('print_count', '已打印')}
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <HipEmptyRow colSpan={cols.size + 1}>
                {items.length === 0
                  ? '没有已关联的体检报告：可先到「关联报告」为居民关联 HIS 体检报告。'
                  : '没有符合筛选条件的居民。'}
              </HipEmptyRow>
            ) : (
              pageRows.map((item) => (
                <tr key={item.record.id}>
                  {cols.has('patient_name') && (
                    <td>
                      <span className="hip-name">{item.resident.name}</span>
                    </td>
                  )}
                  {cols.has('id_card') && <td className="hip-mono">{item.resident.idCard}</td>}
                  {cols.has('region_code') && <td>{regionLabelOrCode(item.resident.regionCode)}</td>}
                  {cols.has('check_date') && <td>{dayKeyOf(item.record.checkDate)}</td>}
                  {cols.has('health_check') && <td className="hip-mono">{item.record.healthCheck}</td>}
                  {cols.has('print_count') && <td className="hip-num">{item.record.printCount} 次</td>}
                  <td>
                    <div className="hip-rowact">
                      <button type="button" className="hip-linkbtn" onClick={() => onPrint(item.record.id)}>
                        <IconPrinter size={13} />
                        打印
                      </button>
                      <button type="button" className="hip-linkbtn danger" onClick={() => setUnlinkTarget(item)}>
                        <IconCircleOff size={13} />
                        取消关联
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <HipPager
        page={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${filtered.length} 条`}
        onPage={setPage}
        onSize={(n) => {
          setPageSize(n)
          setPage(1)
        }}
      />

      {unlinkTarget && (
        <HipModal title="取消关联" onClose={() => setUnlinkTarget(null)} width={430}>
          <div className="hip-modal-body">
            <p className="hip-p">
              将解除 <b>{unlinkTarget.resident.name}</b> 与 HIS 体检编码{' '}
              <span className="hip-mono">{unlinkTarget.record.healthCheck}</span>{' '}
              的关联；解除后该居民回到「关联报告」，可重新关联 HIS 体检报告。
            </p>
          </div>
          <div className="hip-modal-foot">
            <button type="button" className="hip-btn ghost" onClick={() => setUnlinkTarget(null)}>
              取消
            </button>
            <button
              type="button"
              className="hip-btn danger"
              onClick={() => {
                onUnlink(unlinkTarget.record.id)
                setUnlinkTarget(null)
              }}
            >
              解除关联
            </button>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// 体检历史：按天汇总各村人数（列表 / 图表）
// ---------------------------------------------------------------------------

function HistoryView({ items, showToast }: { items: RecordItem[]; showToast: (text: string) => void }) {
  const [year, setYear] = useState(DEMO_YEAR)
  const [regionCode, setRegionCode] = useState('')
  const [view, setView] = useState<'list' | 'chart'>('list')
  const [tick, setTick] = useState(0)

  const days = useMemo(() => {
    const byDay = new Map<string, Map<string, number>>()
    for (const { record, resident } of items) {
      if (record.year !== year || record.status === 'cancelled' || !record.checkDate) continue
      if (regionCode && resident.regionCode !== regionCode) continue
      const day = dayKeyOf(record.checkDate)
      if (!day) continue
      const villages = byDay.get(day) ?? new Map<string, number>()
      villages.set(resident.regionCode, (villages.get(resident.regionCode) ?? 0) + 1)
      byDay.set(day, villages)
    }
    return [...byDay.entries()]
      .map(([day, villages]) => {
        const list = [...villages.entries()]
          .map(([code, count]) => ({ code, label: regionLabelOrCode(code), count }))
          .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-Hans-CN'))
        return { day, villages: list, total: list.reduce((s, v) => s + v.count, 0) }
      })
      .sort((a, b) => (a.day < b.day ? 1 : -1))
  }, [items, year, regionCode, tick])

  const dayAsc = useMemo(() => [...days].reverse(), [days])
  const maxTotal = Math.max(1, ...dayAsc.map((d) => d.total))
  const grandTotal = days.reduce((s, d) => s + d.total, 0)

  const villageTotals = useMemo(() => {
    const map = new Map<string, number>()
    for (const d of days) for (const v of d.villages) map.set(v.code, (map.get(v.code) ?? 0) + v.count)
    return [...map.entries()]
      .map(([code, value]) => ({ label: regionLabelOrCode(code), value }))
      .sort((a, b) => b.value - a.value)
  }, [days])

  return (
    <>
      <HipHead
        icon={<IconHistory size={16} />}
        title="体检历史"
        sub="按体检日期汇总每天、各村的体检人数；切换「图表」可看每日体检人数与各村分布。数据取自当前体检记录（含已登记未关联的居民，不含已取消登记的记录）。"
      />
      <div className="hip-filter chk-filter">
        <label className="hip-field chk-fw-sm">
          <span>年份</span>
          <select className="hip-input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y} 年
              </option>
            ))}
          </select>
        </label>
        <label className="hip-field chk-fw-md">
          <span>所属网格</span>
          <select className="hip-input" value={regionCode} onChange={(e) => setRegionCode(e.target.value)}>
            <option value="">全部</option>
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <div className="chk-filter-end">
          <div className="hip-seg" role="group" aria-label="展示方式">
            <button type="button" className={view === 'list' ? 'is-on' : ''} onClick={() => setView('list')}>
              列表
            </button>
            <button type="button" className={view === 'chart' ? 'is-on' : ''} onClick={() => setView('chart')}>
              图表
            </button>
          </div>
          <button
            type="button"
            className="hip-btn ghost"
            onClick={() => {
              setTick((t) => t + 1)
              showToast('已刷新体检历史。')
            }}
          >
            <IconRefresh size={14} />
            刷新
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <>
          <div className="hip-tablewrap">
            <table className="hip-table chk-table">
              <thead>
                <tr>
                  <th>体检日期</th>
                  <th>各村人数</th>
                  <th>当天合计</th>
                </tr>
              </thead>
              <tbody>
                {days.length === 0 ? (
                  <HipEmptyRow colSpan={3}>
                    {year} 年没有符合条件的体检记录。
                  </HipEmptyRow>
                ) : (
                  days.map((d) => (
                    <tr key={d.day}>
                      <td>{dayLabelOf(d.day)}</td>
                      <td className="chk-wrap-cell">
                        <span className="chk-wrap">
                          {d.villages.map((v) => (
                            <span key={v.code} className="chk-vchip">
                              {v.label}
                              <b>{v.count} 人</b>
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className="hip-num">
                        <b>{d.total} 人</b>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="chk-hist-foot">
            共 {days.length} 天 · 合计 {grandTotal} 人
          </p>
        </>
      ) : (
        <div className="chk-hist-grid">
          <section className="chk-card">
            <h5 className="chk-card-title">
              每日体检人数
              <span>{year} 年</span>
            </h5>
            {dayAsc.length === 0 ? (
              <p className="hip-dim">该年度暂无体检记录。</p>
            ) : (
              <div className="chk-barchart">
                {dayAsc.map((d) => (
                  <div key={d.day} className="chk-barcol" title={`${d.day}：${d.total} 人`}>
                    <b>{d.total}</b>
                    <span className="chk-barcol-bar" style={{ height: `${Math.max(6, (d.total / maxTotal) * 112)}px` }} />
                    <em>{d.day.slice(5)}</em>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="chk-card">
            <h5 className="chk-card-title">
              各村体检人数分布
              <span>合计 {grandTotal} 人</span>
            </h5>
            {villageTotals.length === 0 ? (
              <p className="hip-dim">该年度暂无体检记录。</p>
            ) : (
              <Donut data={villageTotals} />
            )}
          </section>
        </div>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// 公卫体检工作站主壳：以体检记录表为黑板，各区接力
// ---------------------------------------------------------------------------

export default function CheckupPreview() {
  const [nav, setNav] = useState<CheckupView>('notice')
  const [residents, setResidents] = useState<Resident[]>(() => INITIAL_RESIDENTS)
  const [pool, setPool] = useState<Resident[]>(() => SYNC_POOL)
  const [records, setRecords] = useState<ExamRecord[]>(() => INITIAL_RECORDS)
  const [printingId, setPrintingId] = useState<number | null>(null)
  const [toast, showToast] = useHipToast()
  const nextIdRef = useRef(MAX_SEED_RECORD_ID + 1)

  const residentMap = useMemo(() => new Map(residents.map((r) => [r.phrId, r])), [residents])
  const items = useMemo<RecordItem[]>(
    () =>
      records.flatMap((record) => {
        const resident = residentMap.get(record.phrId)
        return resident ? [{ record, resident }] : []
      }),
    [records, residentMap],
  )

  // 通知名单：今年还没有有效体检记录（已登记 / 已关联）的在管居民
  const noticeRows = useMemo(
    () =>
      residents.filter(
        (r) => !records.some((x) => x.phrId === r.phrId && x.year === DEMO_YEAR && x.status !== 'cancelled'),
      ),
    [residents, records],
  )
  // 关联报告：今年已登记日期、尚未关联 HIS 报告
  const unlinkedItems = useMemo(
    () =>
      items.filter(
        ({ record }) =>
          record.year === DEMO_YEAR && record.status !== 'cancelled' && !!record.checkDate && !record.healthCheck,
      ),
    [items],
  )
  // 打印报告：今年已关联 HIS 报告
  const linkedItems = useMemo(
    () => items.filter(({ record }) => record.year === DEMO_YEAR && record.status !== 'cancelled' && !!record.healthCheck),
    [items],
  )
  const printingItem = useMemo(
    () => items.find(({ record }) => record.id === printingId) ?? null,
    [items, printingId],
  )

  // 通知登记：为所选居民写入当天体检日期（已有作废记录则原地复活，否则新增一条 registered 记录）
  const handleRegister = (phrIds: string[]) => {
    if (phrIds.length === 0) return
    const additions: ExamRecord[] = []
    const updates = new Map<string, Partial<ExamRecord>>()
    let nextId = nextIdRef.current
    for (const phrId of phrIds) {
      const existing = records.find((r) => r.phrId === phrId && r.year === DEMO_YEAR)
      if (existing) {
        updates.set(phrId, {
          status: 'registered',
          checkDate: DEMO_NOW_STAMP,
          healthCheck: undefined,
          summary: undefined,
          printCount: 0,
        })
      } else {
        additions.push({
          id: nextId++,
          phrId,
          year: DEMO_YEAR,
          checkDate: DEMO_NOW_STAMP,
          status: 'registered',
          printCount: 0,
          hasLis: false,
        })
      }
    }
    nextIdRef.current = nextId
    setRecords((prev) => [
      ...prev.map((r) => {
        const patch = r.year === DEMO_YEAR ? updates.get(r.phrId) : undefined
        return patch ? { ...r, ...patch } : r
      }),
      ...additions,
    ])
    showToast(
      `通知登记完成：已为 ${phrIds.length} 位居民登记当天日期 ${DEMO_TODAY}，可在「关联报告」中关联报告。`,
    )
  }

  // 从 HIS 同步未体检名单（按村 / 按身份证；只写本页状态）
  const handleSync = (list: Resident[], scope: string) => {
    if (list.length === 0) {
      showToast(`HIS 没有${scope}的未体检名单：该范围内的在管居民均已同步。`)
      return
    }
    const fresh = list.filter((r) => !residents.some((x) => x.phrId === r.phrId))
    setPool((prev) => prev.filter((p) => !list.some((r) => r.phrId === p.phrId)))
    if (fresh.length > 0) setResidents((prev) => [...prev, ...fresh])
    const names = fresh.map((r) => r.name)
    showToast(
      `同步完成：已同步 ${fresh.length} 条到服务器${names.length <= 5 ? `：${names.join('、')}` : ''}，可在「通知」中查看。`,
    )
  }

  // 关联 HIS 体检报告：回写体检编码 → 状态置为已关联 → 进入打印报告
  const handleLink = (recordId: number, healthCheck: string) => {
    const target = records.find((r) => r.id === recordId)
    const resident = target ? residentMap.get(target.phrId) : undefined
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, healthCheck, status: 'completed', hasLis: true } : r)),
    )
    if (resident) {
      showToast(`关联成功：${resident.name} 已关联体检报告 ${healthCheck}，可到「打印报告」输出报告册。`)
    }
  }

  // 取消登记：体检记录作废 → 居民回到通知名单
  const handleUnregister = (recordId: number) => {
    const target = records.find((r) => r.id === recordId)
    const resident = target ? residentMap.get(target.phrId) : undefined
    setRecords((prev) => prev.map((r) => (r.id === recordId ? { ...r, status: 'cancelled' } : r)))
    if (resident) showToast(`已取消登记：${resident.name} 的体检记录已作废，名单回到「通知」。`)
  }

  // 取消关联：清空体检编码 → 回到关联报告
  const handleUnlink = (recordId: number) => {
    const target = records.find((r) => r.id === recordId)
    const resident = target ? residentMap.get(target.phrId) : undefined
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, healthCheck: undefined, status: 'registered' } : r)),
    )
    if (resident) showToast(`已取消关联：${resident.name} 已回到「关联报告」，可重新关联 HIS 体检报告。`)
  }

  const handlePrinted = (recordId: number) => {
    setRecords((prev) => prev.map((r) => (r.id === recordId ? { ...r, printCount: r.printCount + 1 } : r)))
  }

  const handleSaveSummary = (recordId: number, text: string) => {
    setRecords((prev) => prev.map((r) => (r.id === recordId ? { ...r, summary: text || undefined } : r)))
  }

  return (
    <HipShell
      workbench="公卫 · 健康体检工作台"
      groups={NAV_GROUPS}
      active={nav}
      onSelect={(k) => setNav(k as CheckupView)}
      user={CURRENT_USER}
      toast={toast}
    >
      {nav === 'notice' && (
        <NoticeView rows={noticeRows} pool={pool} onRegister={handleRegister} onSync={handleSync} />
      )}
      {nav === 'match' && (
        <MatchView items={unlinkedItems} onLink={handleLink} onUnregister={handleUnregister} />
      )}
      {nav === 'print' && <PrintView items={linkedItems} onPrint={setPrintingId} onUnlink={handleUnlink} />}
      {nav === 'history' && <HistoryView items={items} showToast={showToast} />}
      {nav === 'stats' && <StatsView showToast={showToast} />}
      {printingItem && (
        <ExamPrintDialog
          record={printingItem.record}
          resident={printingItem.resident}
          onClose={() => setPrintingId(null)}
          onPrinted={() => handlePrinted(printingItem.record.id)}
          onSaveSummary={(text) => handleSaveSummary(printingItem.record.id, text)}
          showToast={showToast}
        />
      )}
    </HipShell>
  )
}