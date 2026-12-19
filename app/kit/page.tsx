'use client'

import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Button,
  Card,
  Checkbox,
  Count,
  DataTable,
  Dialog,
  DropdownMenu,
  Empty,
  Field,
  FilterBar,
  Hint,
  Input,
  LinkButton,
  NumberStepper,
  Pagination,
  SearchInput,
  Segmented,
  Select,
  Slider,
  Table,
  TableEmpty,
  Tabs,
  Tag,
  Textarea,
  Toolbar,
  ToolbarSpacer,
  useToast,
  type DataTableColumn,
  type DropdownMenuItem,
  type TagTone,
} from '@/ui/hip'

// ---- 页面内用到的微型图标（内联 SVG，不引图标库） ----

function PlusIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
}

// ---- 强调色演示 ----

const ACCENTS = [
  { name: '靛蓝（demo 默认）', value: '#5b6cff' },
  { name: '青绿', value: '#0d9488' },
  { name: '琥珀', value: '#d97706' },
  { name: '玫红', value: '#e11d48' },
]

// ---- 表格示例数据（纯前端 mock） ----

type LabStatus = '待检' | '检验中' | '已审核' | '已退回'
type StatusFilter = '全部' | LabStatus

interface KitRow {
  id: string
  name: string
  sex: '男' | '女'
  item: string
  dept: string
  time: string
  status: LabStatus
}

const NAMES = ['张明远', '李秀兰', '陈建国', '王芳', '刘志强', '赵敏', '周文博', '吴桂英', '郑浩', '孙丽华', '何俊杰', '许静怡', '高大伟', '林小燕']
const ITEMS = ['血常规（五分类）', '肝功能（十二项）', '尿常规（干化学）', '肾功能（四项）', '血脂四项', '空腹血糖', '电解质（六项）', '心肌酶谱']
const DEPTS = ['全科门诊', '内科门诊', '急诊科', '儿科门诊', '体检中心', '外科门诊']
const STATUSES: LabStatus[] = ['待检', '检验中', '已审核', '已审核', '待检', '已退回', '已审核', '检验中', '待检', '已审核', '检验中', '待检', '已审核', '待检']

const KIT_ROWS: KitRow[] = NAMES.map((name, i) => ({
  id: `LAB-20261219-${String(i + 1).padStart(3, '0')}`,
  name,
  sex: i % 2 === 0 ? '男' : '女',
  item: ITEMS[i % ITEMS.length],
  dept: DEPTS[i % DEPTS.length],
  time: `2026-12-19 ${String(8 + (i % 9)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
  status: STATUSES[i % STATUSES.length],
}))

const TONE_OF_STATUS: Record<LabStatus, TagTone> = {
  待检: 'info',
  检验中: 'warn',
  已审核: 'ok',
  已退回: 'danger',
}

// ---- 页签示例 ----

type KitTab = 'list' | 'basic' | 'cells' | 'items' | 'columns'

const KIT_TABS: { key: KitTab; label: string }[] = [
  { key: 'list', label: '模板列表' },
  { key: 'basic', label: '基本信息' },
  { key: 'cells', label: '表头表尾' },
  { key: 'items', label: '检验项目' },
  { key: 'columns', label: '明细列' },
]

const TAB_PANE: Record<KitTab, ReactNode> = {
  list: (
    <>
      <strong>模板列表</strong>：卡片式列表 + 删除/恢复文字链，用于选择当前编辑的模板。
    </>
  ),
  basic: (
    <>
      <strong>基本信息</strong>：Field + Input / Select / Slider / Checkbox 组成的两列表单。
    </>
  ),
  cells: (
    <>
      <strong>表头表尾</strong>：每一格是一张 CellCard（显示文字 / 数据字段 / 宽度 mm）。
    </>
  ),
  items: (
    <>
      <strong>检验项目</strong>：上行下移删除的行内列表，配合 NumberStepper 调整字号间距。
    </>
  ),
  columns: (
    <>
      <strong>明细列</strong>：字段、列名、宽度、对齐方式四列网格。
    </>
  ),
}

const PAGE_SECTIONS = [
  { id: 'buttons', label: '按钮' },
  { id: 'form', label: '表单字段' },
  { id: 'controls', label: '选择与调节' },
  { id: 'tag', label: '状态标签' },
  { id: 'table', label: '表格' },
  { id: 'surface', label: '卡片与工具条' },
  { id: 'overlay', label: '弹层与反馈' },
]

export default function KitPage() {
  // 主题强调色
  const [oc, setOc] = useState(ACCENTS[0].value)

  // 反馈
  const [toast, showToast] = useToast()

  // 表单示例
  const [patientName, setPatientName] = useState('')
  const [dept, setDept] = useState('全科门诊')
  const [searchDemo, setSearchDemo] = useState('')
  const [watermark, setWatermark] = useState(true)

  // 选择与调节
  const [scope, setScope] = useState<'all' | 'builtin' | 'custom'>('all')
  const [layout, setLayout] = useState<'dual' | 'single'>('dual')
  const [tab, setTab] = useState<KitTab>('list')
  const [rowsPerPage, setRowsPerPage] = useState(13)
  const [zoom, setZoom] = useState(100)
  const [numX, setNumX] = useState(18)
  const [numW, setNumW] = useState(176)
  const [numR, setNumR] = useState(3)

  // 表格
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('全部')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [picked, setPicked] = useState<string | null>(null)

  // 弹层
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftDept, setDraftDept] = useState('全科门诊')
  const [draftNote, setDraftNote] = useState('')

  const filtered = useMemo(() => {
    const kw = keyword.trim()
    return KIT_ROWS.filter((r) => {
      if (statusFilter !== '全部' && r.status !== statusFilter) return false
      if (!kw) return true
      return r.name.includes(kw) || r.item.includes(kw) || r.id.includes(kw)
    })
  }, [keyword, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const columns = useMemo<DataTableColumn<KitRow>[]>(
    () => [
      { key: 'id', header: '检验单号', width: 150, cell: (r) => <span className="hip-mono">{r.id}</span> },
      { key: 'name', header: '姓名', width: 72, cell: (r) => <span className="hip-name">{r.name}</span> },
      { key: 'sex', header: '性别', width: 52, align: 'center', cell: (r) => r.sex },
      { key: 'item', header: '申请项目', cell: (r) => r.item },
      { key: 'dept', header: '申请科室', width: 92, cell: (r) => r.dept },
      { key: 'status', header: '状态', width: 80, cell: (r) => <Tag tone={TONE_OF_STATUS[r.status]}>{r.status}</Tag> },
      {
        key: 'ops',
        header: '操作',
        width: 112,
        cell: (r) => (
          <span className="hip-rowact">
            <LinkButton
              onClick={(e) => {
                e.stopPropagation()
                showToast(`${r.name} · ${r.item}（演示）`)
              }}
            >
              查看
            </LinkButton>
            <LinkButton
              variant="subtle"
              onClick={(e) => {
                e.stopPropagation()
                showToast(`补打任务已发送：${r.id}（演示）`)
              }}
            >
              补打
            </LinkButton>
          </span>
        ),
      },
    ],
    [showToast],
  )

  const menuItems: DropdownMenuItem[] = [
    { key: 'text', label: '插入文本', onSelect: () => showToast('插入：文本（演示）') },
    { key: 'grid', label: '插入表格', onSelect: () => showToast('插入：表格（演示）') },
    { key: 'rule', label: '插入分隔线', onSelect: () => showToast('插入：分隔线（演示）') },
    { key: 'lock', label: '锁定位置', disabled: true },
    { key: 'del', label: '删除选中', danger: true, onSelect: () => showToast('删除选中元素（演示）') },
  ]

  const resetFilters = () => {
    setKeyword('')
    setStatusFilter('全部')
    setPage(1)
  }

  const saveDraft = () => {
    const name = draftName.trim()
    if (!name) {
      showToast('请填写患者姓名再保存。')
      return
    }
    setDialogOpen(false)
    setDraftName('')
    setDraftNote('')
    showToast(`已创建检验申请：${name} · ${draftDept}（演示）`)
  }

  return (
    <main className="kit-page hip-ui" style={{ '--hip-oc': oc } as CSSProperties}>
      {/* ---- 头部 ---- */}
      <header className="kit-hero">
        <p className="kit-kicker">HIP UI · COMPONENT KIT</p>
        <h1>从 PACS / LIS 临床工作台 demo 抽出来的可复用控件</h1>
        <p className="kit-lead">
          纯 React + 手写 CSS，不依赖任何组件库、Tailwind 或图标库。样式来自 demo 里的 <code>.hip-*</code> 规则，
          只把写死的颜色收敛成 <code>--hip-oc</code> / <code>--hip-line</code> 等变量，右边点色块就能整页换主题色。
          每一节都标注了可对照替换的 Litefy UI 同类组件，方便决定哪些值得换。
        </p>
        <div className="kit-hero-foot">
          <div className="kit-metrics">
            <span><i />7 组控件</span>
            <span><i />0 运行时依赖</span>
            <span><i />1 份 styles.css</span>
            <span><i />仅 React 19</span>
          </div>
          <div className="kit-swatches" role="group" aria-label="切换强调色">
            强调色
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                className="kit-swatch"
                style={{ background: a.value }}
                title={a.name}
                aria-label={`强调色：${a.name}`}
                aria-pressed={oc === a.value}
                onClick={() => setOc(a.value)}
              />
            ))}
          </div>
        </div>
        <nav className="kit-nav" aria-label="组件分区导航">
          {PAGE_SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
      </header>

      {/* ---- 01 按钮 ---- */}
      <section id="buttons" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">01</span>
          <h2>按钮 Button</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>Button / buttonVariants</code>
          </p>
        </div>
        <div className="kit-grid">
          <div className="kit-block">
            <p className="kit-block-label">BUTTON · 常规 / 小号</p>
            <div className="kit-row">
              <Button>
                <PlusIcon />
                新建申请
              </Button>
              <Button variant="ghost">打印预览</Button>
              <Button variant="danger">
                <TrashIcon />
                删除
              </Button>
              <Button disabled>已锁定</Button>
            </div>
            <div className="kit-row">
              <Button size="sm">保存</Button>
              <Button size="sm" variant="ghost">取消</Button>
              <Button size="sm" variant="danger">退回</Button>
              <Button size="sm" disabled>禁用</Button>
            </div>
          </div>
          <div className="kit-block">
            <p className="kit-block-label">LINK BUTTON · 行内操作</p>
            <div className="kit-row">
              <LinkButton>查看报告</LinkButton>
              <LinkButton variant="subtle">补打</LinkButton>
              <LinkButton variant="danger">
                <TrashIcon />
                删除模板
              </LinkButton>
              <LinkButton disabled>无权限</LinkButton>
            </div>
            <Hint>用于表格操作列与卡片右上角，hover 才出现下划线；主色跟随 --hip-oc。</Hint>
          </div>
        </div>
      </section>

      {/* ---- 02 表单字段 ---- */}
      <section id="form" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">02</span>
          <h2>表单字段 Form</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>Input / Select / Textarea / Checkbox / Field</code>
          </p>
        </div>
        <div className="kit-grid">
          <div className="kit-block">
            <p className="kit-block-label">FIELD + INPUT / SELECT / TEXTAREA</p>
            <div className="hip-form2">
              <Field label="患者姓名" required>
                <Input value={patientName} placeholder="请输入姓名" onChange={(e) => setPatientName(e.target.value)} />
              </Field>
              <Field label="申请科室">
                <Select value={dept} onChange={(e) => setDept(e.target.value)}>
                  {DEPTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="备注" className="kit-span2">
                <Textarea rows={2} placeholder="临床诊断、用药情况等" />
              </Field>
            </div>
          </div>
          <div className="kit-block">
            <p className="kit-block-label">SEARCH / CHECKBOX / STATES</p>
            <div className="kit-row">
              <SearchInput value={searchDemo} onValueChange={setSearchDemo} placeholder="搜索患者 / 单号" />
              <Checkbox label="打印背景水印" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} />
            </div>
            <div className="kit-row">
              <Input inputSize="sm" defaultValue="LAB-20261219-001" aria-label="检验单号（只读）" readOnly style={{ width: 156 }} />
              <Input placeholder="禁用态" disabled style={{ width: 112 }} />
            </div>
            <Hint>
              8px 圆角 + 1px 描边；聚焦时 2px 强调色 outline，不改变布局。当前输入：{patientName || '—'} / {dept} / 水印{watermark ? '开' : '关'}
            </Hint>
          </div>
        </div>
      </section>

      {/* ---- 03 选择与调节 ---- */}
      <section id="controls" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">03</span>
          <h2>选择与调节 Controls</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>Segmented / Tabs / Slider / NumberStepper</code>
          </p>
        </div>
        <div className="kit-grid is-2">
          <div className="kit-block">
            <p className="kit-block-label">SEGMENTED · 互斥分段</p>
            <Segmented
              full
              ariaLabel="模板范围"
              value={scope}
              onChange={setScope}
              options={[
                { value: 'all', label: '全部模板' },
                { value: 'builtin', label: '内置模板' },
                { value: 'custom', label: '自定义' },
              ]}
            />
            <Segmented
              ariaLabel="报告版式"
              value={layout}
              onChange={setLayout}
              options={[
                { value: 'dual', label: '双栏' },
                { value: 'single', label: '单栏' },
              ]}
            />
            <Hint>当前：{scope} / {layout === 'dual' ? '双栏' : '单栏'}</Hint>
          </div>
          <div className="kit-block">
            <p className="kit-block-label">TABS · 胶囊页签</p>
            <Tabs ariaLabel="模板编辑页签" tabs={KIT_TABS} value={tab} onChange={setTab} />
            <div className="kit-pane">{TAB_PANE[tab]}</div>
          </div>
          <div className="kit-block">
            <p className="kit-block-label">SLIDER</p>
            <Slider label="每栏行数（行）" value={rowsPerPage} min={1} max={30} onChange={setRowsPerPage} />
            <Slider label="预览缩放（%）" value={zoom} min={30} max={150} step={5} unit="%" onChange={setZoom} />
            <Slider label="禁用态" value={40} min={0} max={100} disabled onChange={() => {}} />
          </div>
          <div className="kit-block">
            <p className="kit-block-label">NUMBER STEPPER</p>
            <div className="kit-steppers">
              <NumberStepper label="X 坐标（mm）" value={numX} min={0} max={180} onChange={setNumX} />
              <NumberStepper label="宽度（mm）" value={numW} min={10} max={190} onChange={setNumW} />
              <NumberStepper label="圆角（mm）" value={numR} min={0} max={10} step={0.5} onChange={setNumR} />
            </div>
            <Hint>当前：x={numX} · w={numW} · r={numR}；−/+ 每次加减 step，直接输入也会夹到区间内。</Hint>
          </div>
        </div>
      </section>

      {/* ---- 04 状态标签 ---- */}
      <section id="tag" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">04</span>
          <h2>状态标签 Tag</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 Badge / 标签类（本作品集目前在用 <code>chip</code> 工具类）
          </p>
        </div>
        <div className="kit-row">
          <Tag tone="info">待检</Tag>
          <Tag tone="warn">检验中</Tag>
          <Tag tone="ok">已审核</Tag>
          <Tag tone="danger">已退回</Tag>
          <Tag tone="mute">已作废</Tag>
          <Tag tone="primary">内置模板</Tag>
        </div>
        <Hint>六档语义色，只用于状态与来源；primary 跟随 --hip-oc，可与分组筛选配合使用。</Hint>
      </section>

      {/* ---- 05 表格 ---- */}
      <section id="table" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">05</span>
          <h2>表格 Table</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>List</code> / 表格类组件，或为原生 <code>&lt;table&gt;</code> 换皮
          </p>
        </div>
        <div className="kit-block" style={{ gap: 10 }}>
          <FilterBar>
            <SearchInput
              value={keyword}
              onValueChange={(v) => {
                setKeyword(v)
                setPage(1)
              }}
              width={210}
              placeholder="搜索姓名 / 项目 / 单号"
              aria-label="搜索检验申请"
            />
            <Field label="状态">
              <Select
                value={statusFilter}
                style={{ width: 120 }}
                onChange={(e) => {
                  setStatusFilter(e.target.value as StatusFilter)
                  setPage(1)
                }}
              >
                {(['全部', '待检', '检验中', '已审核', '已退回'] as StatusFilter[]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
            <ToolbarSpacer />
            <Count>共 {filtered.length} 条</Count>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              重置筛选
            </Button>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <PlusIcon />
              新建申请
            </Button>
          </FilterBar>
          <DataTable
            columns={columns}
            rows={pageRows}
            rowKey={(r) => r.id}
            empty="没有符合条件的申请单"
            pickedKey={picked}
            onRowClick={(r) => setPicked(r.id)}
            aria-label="检验申请列表"
          />
          <Pagination
            page={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            options={[5, 10, 20]}
            summary={picked ? `已选中 ${picked}` : '点击任意行选中'}
            onPage={setPage}
            onSize={(n) => {
              setPageSize(n)
              setPage(1)
            }}
          />
        </div>
        <div className="kit-grid">
          <div className="kit-block">
            <p className="kit-block-label">TABLE + TABLEEMPTY · 原生组合与空态</p>
            <Table>
              <thead>
                <tr>
                  <th scope="col">项目</th>
                  <th scope="col">结果</th>
                  <th scope="col" className="is-right">
                    参考范围
                  </th>
                </tr>
              </thead>
              <tbody>
                <TableEmpty colSpan={3}>暂无检验结果</TableEmpty>
              </tbody>
            </Table>
          </div>
          <div className="kit-block">
            <p className="kit-block-label">EMPTY / HINT</p>
            <Empty>暂无符合条件的记录</Empty>
            <Hint>Empty 用于卡片或面板内部；表格空态用 TableEmpty 或 DataTable 的 empty 属性。行悬浮浅灰、选中行用强调色 7% 淡底。</Hint>
          </div>
        </div>
      </section>

      {/* ---- 06 卡片与工具条 ---- */}
      <section id="surface" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">06</span>
          <h2>卡片与工具条 Card / Toolbar</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>Card</code> 与页面操作条（工具条 / 筛选条 / 计数）
          </p>
        </div>
        <div className="kit-grid">
          <Card
            title="申请单信息"
            extra={
              <LinkButton variant="subtle" onClick={() => showToast('编辑申请单（演示）')}>
                编辑
              </LinkButton>
            }
          >
            <Toolbar>
              <Count>共 3 个检验项目</Count>
              <ToolbarSpacer />
              <Button size="sm" variant="ghost" onClick={() => showToast('打印预览（演示）')}>
                打印预览
              </Button>
              <Button size="sm" onClick={() => showToast('已审核通过（演示）')}>
                审核通过
              </Button>
            </Toolbar>
            <div className="hip-p">血常规（五分类）· 肝功能（十二项）· 尿常规（干化学）</div>
            <Hint>Card 自带 10px 内边距、10px 圆角与 8px 纵向间距；Toolbar 负责折行与两端对齐。</Hint>
          </Card>
          <Card title="待办提醒" extra={<Tag tone="warn">2 条</Tag>}>
            <Empty>今天没有待处理的危急值</Empty>
            <Hint>面板没有内容时用 Empty 居中占位，Card 的 extra 槽适合放计数或文字链。</Hint>
          </Card>
        </div>
      </section>

      {/* ---- 07 弹层与反馈 ---- */}
      <section id="overlay" className="kit-sec">
        <div className="kit-sec-head">
          <span className="kit-sec-no">07</span>
          <h2>弹层与反馈 Dialog / DropdownMenu / Toast</h2>
          <p className="kit-map">
            可对照替换 Litefy 的 <code>Dialog / DropdownMenu / Toast</code>
          </p>
        </div>
        <div className="kit-row">
          <Button onClick={() => setDialogOpen(true)}>打开弹窗</Button>
          <DropdownMenu label="插入元素" items={menuItems} triggerVariant="ghost" />
          <Button variant="ghost" onClick={() => showToast('已发送打印任务：血常规报告单 · A5 横向（演示）')}>
            触发 Toast
          </Button>
        </div>
        <Hint>
          Dialog 通过 Portal 挂到 body 并锁背景滚动，Esc / 点遮罩 / 右上角 × 都能关闭；DropdownMenu 点空白或 Esc 收起；
          useToast 返回 [提示节点, 触发函数]，3.2 秒自动消失。
        </Hint>
      </section>

      <p className="kit-foot">
        全部导出见 <code>ui/hip/index.ts</code>，样式见 <code>ui/hip/styles.css</code>，选用说明与 Litefy 对照表见 <code>ui/hip/README.md</code>。
        本页路由 <code>/kit</code> 为内部预览，未加入主页导航。
      </p>

      {/* ---- 弹窗示例 ---- */}
      {dialogOpen && (
        <Dialog
          title="新建检验申请"
          onClose={() => setDialogOpen(false)}
          width={480}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                取消
              </Button>
              <Button onClick={saveDraft}>保存</Button>
            </>
          }
        >
          <div className="hip-form2">
            <Field label="患者姓名" required>
              <Input value={draftName} placeholder="请输入姓名" onChange={(e) => setDraftName(e.target.value)} />
            </Field>
            <Field label="申请科室">
              <Select value={draftDept} onChange={(e) => setDraftDept(e.target.value)}>
                {DEPTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="备注" className="kit-span2">
              <Textarea rows={3} value={draftNote} placeholder="临床诊断、用药情况等" onChange={(e) => setDraftNote(e.target.value)} />
            </Field>
          </div>
          <Hint>保存时会校验患者姓名，成功后在页面底部弹出 Toast。</Hint>
        </Dialog>
      )}

      {toast}
    </main>
  )
}