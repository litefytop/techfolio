'use client'

// ops-web 客户端演示（详情浮层「后台管理 / 分发页」两个 tab，view 属性驱动）：
// admin = 管理端外壳（侧边栏：客户端发布 / 应用商店管理 / 文档库 / 网络监控 / 设备日志 / 安全设置，
//   对齐真实「院内运维工作台」）；网络监控页逐块镜像真实「网络设备监控」（设备 tab / 设备信息卡 /
//   实时吞吐 / 端口面板 / 端口表格 + 右侧登记抽屉：用途 / 链路模式 / VLAN / 备注 / 操作人 /
//   变更时间线，保存仅写前端 state）；
// download = 使用者分发页，结构逐块镜像真实 LitefyDownloadPage（/litefy/download）：
//   顶栏「院内应用商店」→ HIP 客户端 hero（最新版本 + 下载按钮）→ 常用软件货架（分类 tab +
//   行式货架：图标/名称/版本/分类/说明/文件·大小·来源）→ 压缩包工具（与安装软件分流）→
//   客户端历史安装包 → 页脚。
// 纯前端 mock 数据，不连内网设备、不执行 SSH——与 ops-web README 演示区同一口径；
// 后台表格列名与行内操作镜像真实页（应用商店：应用/分类/版本/大小/更新时间/上架 + 编辑/下架并删除；
// 文档库：文档/分类/大小/更新时间 + 预览/下载/更新/删除）；数据为编造泛化样例。

import { useEffect, useMemo, useState, useId } from 'react'

import CloseX from '@/components/ui/CloseX'

// ---- mock 数据（全部编造，不含真实内网信息）----

interface MockApp {
  name: string
  category: string
  version: string
  size: string
  fileName: string
  notes: string
  official: string
  published: boolean
  updated: string
}

const MOCK_APPS: MockApp[] = [
  {
    name: '7-Zip', category: '工具', version: '24.09', size: '1.6 MB',
    fileName: '7z2409-x64.exe', notes: '开源压缩工具，支持 7z / ZIP / RAR 解压',
    official: 'www.7-zip.org', published: true, updated: '2026/12/10 09:12',
  },
  {
    name: 'Notepad++', category: '工具', version: '8.7.6', size: '3.4 MB',
    fileName: 'npp.8.7.6.Installer.x64.exe', notes: '轻量文本 / 代码编辑器',
    official: 'notepad-plus-plus.org', published: true, updated: '2026/12/08 16:34',
  },
  {
    name: 'VLC media player', category: '多媒体', version: '3.0.21', size: '41 MB',
    fileName: 'vlc-3.0.21-win64.exe', notes: '多媒体播放器，培训视频回放用',
    official: 'www.videolan.org', published: true, updated: '2026/12/02 18:58',
  },
  {
    name: 'Keil MDK', category: '开发', version: '5.39', size: '912 MB',
    fileName: 'MDK539.EXE', notes: '嵌入式开发环境（设备联调临时上架）',
    official: 'www.keil.com', published: false, updated: '2026/11/26 11:20',
  },
  {
    name: 'PuTTY', category: '工具', version: '0.83', size: '3.2 MB',
    fileName: 'putty-64bit-0.83-installer.msi', notes: 'SSH / Telnet 终端',
    official: 'www.putty.org', published: true, updated: '2026/11/20 14:05',
  },
]

// 压缩包与安装软件分流展示（镜像真实页 1.63.0 行为：zip 不是安装程序）
const MOCK_ARCHIVES = [
  {
    name: 'Wireshark 便携版', category: '网络', version: '4.4.2', size: '88 MB',
    fileName: 'wireshark-portable-4.4.2.zip', notes: '免安装抓包工具，链路排障用',
    official: 'www.wireshark.org', updated: '11-18',
  },
]

// 客户端历史安装包（dist 域产物）
const MOCK_DIST = [
  { name: 'hip-client-setup-2.4.1.exe', ext: 'EXE', size: '48.2 MB', date: '12-13' },
  { name: 'hip-client-setup-2.4.0.exe', ext: 'EXE', size: '47.9 MB', date: '11-29' },
]

// 客户端发布记录（管理端「客户端发布」页 mock）
const MOCK_CLIENT = [
  { v: '2.4.1', file: 'hip-client-setup-2.4.1.exe', size: '48.2 MB', date: '2026/12/13 18:20', notes: '网络监控页新增端口变更时间线', current: true },
  { v: '2.4.0', file: 'hip-client-setup-2.4.0.exe', size: '47.9 MB', date: '2026/11/29 15:02', notes: '端口人工登记与台账时间线上线', current: false },
  { v: '2.3.2', file: 'hip-client-setup-2.3.2.exe', size: '47.6 MB', date: '2026/11/08 10:44', notes: 'Syslog 接收队列优化，队满丢弃不阻塞主服务', current: false },
]

const LATEST = { version: '2.4.1', notes: '网络监控页新增端口变更时间线', date: '12-13' }

const MOCK_DOCS = [
  { title: '网络拓扑图（2026Q4）', name: '网络拓扑图-2026Q4.xlsx', category: '网络', size: '284 KB', updated: '2026/12/12 08:41' },
  { title: '设备台账：交换与路由', name: '设备台账-交换与路由.docx', category: '网络', size: '96 KB', updated: '2026/12/05 09:20' },
  { title: '等保整改技术方案', name: '等保整改-技术方案.pdf', category: '安全', size: '2.1 MB', updated: '2026/11/28 15:47' },
  { title: '机房巡检记录（11月）', name: '机房巡检记录-11月.pdf', category: '运维', size: '740 KB', updated: '2026/11/30 10:03' },
]

interface MockLog {
  t: string
  host: string
  ip: string
  sev: 'info' | 'notice' | 'warning' | 'error'
  tag: string
  msg: string
}

// syslog mock（编造泛化样例）：镜像真实页节奏——出口路由约每 44s 一条 SNMP 认证成功（信息），
// 穿插汇聚/接入设备的 SSH 登录与 CPCAR 事件；默认 50/页，条数足够翻页演示。
function buildMockLogs(): MockLog[] {
  const curated: MockLog[] = [
    { t: '2026-12-17 14:53:23', host: 'NBR612 出口路由', ip: '10.10.0.254', sev: 'info', tag: '', msg: '*Dec 17 14:53:22: %SNMP-6-AUTHSUCC: Authentication success for SNMP req from host 10.10.1.16' },
    { t: '2026-12-17 14:52:39', host: 'NBR612 出口路由', ip: '10.10.0.254', sev: 'info', tag: '', msg: '*Dec 17 14:52:37: %SNMP-6-AUTHSUCC: Authentication success for SNMP req from host 10.10.1.16' },
    { t: '2026-12-17 14:51:53', host: 'NBR612 出口路由', ip: '10.10.0.254', sev: 'info', tag: '', msg: '*Dec 17 14:51:52: %SNMP-6-AUTHSUCC: Authentication success for SNMP req from host 10.10.1.16' },
    { t: '2026-12-17 14:50:23', host: '华为 S5720 汇聚', ip: '10.10.0.1', sev: 'notice', tag: '', msg: '*Dec 17 14:50:21: %SHELL-5-LOGIN: SSH 登录成功（管理终端 10.10.1.16）' },
    { t: '2026-12-17 14:48:07', host: '一楼接入交换机', ip: '10.10.1.11', sev: 'warning', tag: 'LINK', msg: '*Dec 17 14:48:04: %LINK-3-UPDOWN: GigabitEthernet0/4 链路状态变为 down' },
    { t: '2026-12-17 14:47:21', host: '二楼接入交换机', ip: '10.10.1.12', sev: 'info', tag: '', msg: '*Dec 17 14:47:19: %LINEPROTO-5-UPDOWN: Vlan20 线路协议恢复 up' },
    { t: '2026-12-17 14:43:37', host: '华为 S5720 汇聚', ip: '10.10.0.1', sev: 'warning', tag: 'CPU', msg: 'Dec 17 2026 14:43:35 %%01DEFD/6/CPCAR_DROP_CPU(l):Rate of packets to cpu exceeded the CPCAR limit on the LPU in slot 0. (Protocol=snmp, CIR/CBS=128/24064, ExceededPacketCount=12)' },
  ]
  const p2 = (x: number) => String(x).padStart(2, '0')
  const fmt = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`
  const hm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`
  const logs: MockLog[] = []
  let t = Date.parse('2026-12-17T14:42:40')
  let i = 0
  while (logs.length < 56) {
    const d = new Date(t)
    const r = i % 9
    if (r === 4) {
      logs.push({ t: fmt(d), host: '华为 S5720 汇聚', ip: '10.10.0.1', sev: 'warning', tag: 'CPU', msg: `Dec 17 2026 ${hm(d)} %%01DEFD/6/CPCAR_DROP_CPU(l):Rate of packets to cpu exceeded the CPCAR limit on the LPU in slot 0. (Protocol=snmp, CIR/CBS=128/24064, ExceededPacketCount=${8 + (i % 5)})` })
    } else if (r === 7) {
      logs.push({ t: fmt(d), host: '一楼接入交换机', ip: '10.10.1.11', sev: 'notice', tag: '', msg: `*Dec 17 ${hm(d)}: %SHELL-5-LOGIN: SSH 登录成功（管理终端 10.10.1.16）` })
    } else {
      logs.push({ t: fmt(d), host: 'NBR612 出口路由', ip: '10.10.0.254', sev: 'info', tag: '', msg: `*Dec 17 ${hm(d)}: %SNMP-6-AUTHSUCC: Authentication success for SNMP req from host 10.10.1.16` })
    }
    t -= (38 + (i % 5) * 4) * 1000
    i++
  }
  return [...curated, ...logs]
}

const MOCK_LOGS = buildMockLogs()

const SEV_TEXT: Record<string, string> = { info: '信息', notice: '通知', warning: '警告', error: '错误' }
const SEV_CLASS: Record<string, string> = { info: 'mute', notice: 'ok', warning: 'warn', error: 'bad' }

type PortKind = 'copper' | 'fiber'

interface MockHistory {
  t: string
  act: '新建' | '修改'
  by: string
  detail: string
}

interface MockPort {
  name: string
  kind: PortKind
  up: boolean
  speed: string
  inBps: string
  outBps: string
  mode: 'ACCESS' | 'TRUNK'
  auto: boolean
  vlan: string
  usage?: string
  note?: string
  history: MockHistory[]
}

interface MockDevice {
  id: string
  sysName: string
  vendor: string
  model: string
  ip: string
  online: boolean
  uptime: string
  lastTry: string
  thruIn: string
  thruOut: string
  thruAt: string
  error?: string
  ports: MockPort[]
}

interface PortReg {
  usage?: string
  note?: string
  hist?: MockHistory[]
}

// 端口人工登记样例（编造：泛化科室名 + 文档型 IP，不含真实内网信息）
const HIST_REG: MockHistory[] = [
  { t: '2026/12/16 15:37', act: '修改', by: 'opsadmin', detail: 'IP：（空）→ 10.10.1.24' },
  { t: '2026/12/15 20:50', act: '新建', by: 'opsadmin', detail: '新建台账（链路模式=ACCESS；VLAN=20；备注=门诊护士站）' },
]

const HIST_NEW: MockHistory[] = [
  { t: '2026/12/11 09:26', act: '新建', by: 'opsadmin', detail: '新建台账（链路模式=ACCESS；VLAN=20）' },
]

const BPS_UP: [string, string][] = [
  ['↓ 329 Kbps', '↑ 1.3 Mbps'],
  ['↓ 17.8 Kbps', '↑ 18.1 Kbps'],
  ['↓ 15.6 Kbps', '↑ 31 bps'],
  ['↓ 70 bps', '↑ 5.4 Kbps'],
  ['↓ 4.4 Kbps', '↑ 4.0 Kbps'],
  ['↓ 5.4 Kbps', '↑ 16.7 Kbps'],
  ['↓ 2.0 Kbps', '↑ 6.2 Kbps'],
]

function bpsFor(n: number, uplink: boolean, up: boolean): [string, string] {
  if (!up) return ['↓ 0', '↑ 0']
  if (uplink) return ['↓ 180 Mbps', '↑ 95 Mbps']
  return BPS_UP[n % BPS_UP.length]
}

function buildPorts(
  kind: PortKind,
  count: number,
  startNo: number,
  o: {
    speed: string
    down?: number[]
    trunk?: number[]
    vlanTrunk?: string
    vlanAccess?: string
    reg?: Record<number, PortReg>
  },
): MockPort[] {
  const down = new Set(o.down ?? [])
  const trunk = new Set(o.trunk ?? [])
  return Array.from({ length: count }, (_, i): MockPort => {
    const n = startNo + i
    const up = !down.has(n)
    const isTrunk = trunk.has(n)
    const r = o.reg?.[n]
    const [inBps, outBps] = bpsFor(n, isTrunk && up, up)
    return {
      name: `${kind === 'copper' ? 'GigabitEthernet' : 'SFP'}${n}`,
      kind,
      up,
      speed: up ? o.speed : '未连接',
      inBps,
      outBps,
      mode: isTrunk ? 'TRUNK' : 'ACCESS',
      auto: !r,
      vlan: isTrunk ? o.vlanTrunk ?? '' : o.vlanAccess ?? '',
      usage: r?.usage,
      note: r?.note,
      history: r?.hist ?? [],
    }
  })
}

// 设备与端口数据全部为编造泛化样例（楼层命名 + 文档型 IP），不含真实内网信息
const MOCK_DEVICES: MockDevice[] = [
  {
    id: 'access-1f',
    sysName: '一楼接入交换机',
    vendor: 'Ruijie',
    model: '锐捷 RG-NBS3200-24GT4XS',
    ip: '10.10.1.11',
    online: true,
    uptime: '40 天 22 小时',
    lastTry: '2026/12/17 14:52',
    thruIn: '↓ 1.9 Mbps',
    thruOut: '↑ 1.9 Mbps',
    thruAt: '14:53:24',
    ports: [
      ...buildPorts('copper', 24, 1, {
        speed: '1.0 Gbps',
        down: [4, 7, 10, 15, 21, 22],
        trunk: [1, 2],
        vlanTrunk: '1-7',
        vlanAccess: '20',
        reg: {
          5: { note: '门诊护士站', hist: HIST_REG },
          9: { usage: '医生办公室', hist: HIST_NEW },
        },
      }),
      ...buildPorts('fiber', 4, 25, { speed: '1.0 Gbps', down: [25, 26, 27, 28], trunk: [25, 26, 27, 28], vlanTrunk: '1-7', vlanAccess: '' }),
    ],
  },
  {
    id: 'access-2f',
    sysName: '二楼接入交换机',
    vendor: 'Ruijie',
    model: '锐捷 RG-NBS3200-24GT4XS',
    ip: '10.10.1.12',
    online: true,
    uptime: '41 天 1 小时',
    lastTry: '2026/12/17 14:52',
    thruIn: '↓ 3.4 Mbps',
    thruOut: '↑ 2.8 Mbps',
    thruAt: '14:53:20',
    ports: [
      ...buildPorts('copper', 24, 1, {
        speed: '1.0 Gbps',
        down: [12, 13, 24],
        trunk: [1],
        vlanTrunk: '1-7',
        vlanAccess: '20',
        reg: {
          8: { note: '病区打印机', hist: HIST_NEW },
        },
      }),
      ...buildPorts('fiber', 4, 25, { speed: '1.0 Gbps', down: [27, 28], trunk: [25, 26, 27, 28], vlanTrunk: '1-7', vlanAccess: '' }),
    ],
  },
  {
    id: 'access-3f',
    sysName: '三楼接入交换机',
    vendor: 'Ruijie',
    model: '锐捷 RG-NBS3200-24GT4XS',
    ip: '10.10.1.13',
    online: true,
    uptime: '12 天 3 小时',
    lastTry: '2026/12/17 14:51',
    thruIn: '↓ 0.8 Mbps',
    thruOut: '↑ 0.6 Mbps',
    thruAt: '14:53:11',
    ports: [
      ...buildPorts('copper', 24, 1, {
        speed: '1.0 Gbps',
        down: [3, 5, 6, 7, 8, 9, 10],
        trunk: [1, 2],
        vlanTrunk: '1-7',
        vlanAccess: '30',
        reg: {
          20: { usage: '档案室', hist: HIST_NEW },
        },
      }),
      ...buildPorts('fiber', 4, 25, { speed: '1.0 Gbps', down: [26, 27, 28], trunk: [25, 26], vlanTrunk: '1-7', vlanAccess: '' }),
    ],
  },
  {
    id: 'access-hw',
    sysName: '华为 S5700 接入',
    vendor: 'Huawei',
    model: '华为 S5700-28X-LI',
    ip: '10.10.1.14',
    online: true,
    uptime: '23 天 9 小时',
    lastTry: '2026/12/17 14:52',
    thruIn: '↓ 1.2 Mbps',
    thruOut: '↑ 1.0 Mbps',
    thruAt: '14:53:15',
    ports: [
      ...buildPorts('copper', 24, 1, {
        speed: '1.0 Gbps',
        down: [6, 11, 18],
        trunk: [1, 2],
        vlanTrunk: '1-7',
        vlanAccess: '20',
        reg: {
          14: { usage: '会议室', hist: HIST_NEW },
        },
      }),
      ...buildPorts('fiber', 4, 25, { speed: '1.0 Gbps', down: [28], trunk: [25, 26, 27, 28], vlanTrunk: '1-7', vlanAccess: '' }),
    ],
  },
  {
    id: 'agg-core',
    sysName: '华为 S5720 汇聚',
    vendor: 'Huawei',
    model: '华为 S5720-52X-EI',
    ip: '10.10.0.1',
    online: true,
    uptime: '97 天 4 小时',
    lastTry: '2026/12/17 14:52',
    thruIn: '↓ 18.4 Mbps',
    thruOut: '↑ 16.2 Mbps',
    thruAt: '14:53:18',
    ports: [
      ...buildPorts('copper', 48, 1, {
        speed: '1.0 Gbps',
        down: [19, 20, 35, 41],
        trunk: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
        vlanTrunk: '10,20,30',
        vlanAccess: '99',
        reg: {
          24: { note: '带外管理网段', hist: HIST_NEW },
        },
      }),
      ...buildPorts('fiber', 4, 49, { speed: '10 Gbps', trunk: [49, 50, 51, 52], vlanTrunk: '10,20,30', vlanAccess: '' }),
    ],
  },
  {
    id: 'edge-rt',
    sysName: 'NBR612 出口路由',
    vendor: 'Ruijie',
    model: '锐捷 NBR612',
    ip: '10.10.0.254',
    online: false,
    uptime: '—',
    lastTry: '2026/12/17 14:41',
    thruIn: '—',
    thruOut: '—',
    thruAt: '—',
    error: 'SNMP 超时（重试 3 次后放弃）',
    ports: [
      ...buildPorts('copper', 8, 1, { speed: '1.0 Gbps', down: [1, 2, 3, 4, 5, 6, 7, 8], trunk: [1], vlanTrunk: '99', vlanAccess: '10' }),
      ...buildPorts('fiber', 2, 9, { speed: '10 Gbps', down: [9, 10], trunk: [9, 10], vlanTrunk: '99', vlanAccess: '' }),
    ],
  },
]

// 同款端口图形路径（copper viewBox 0 0 1244 1024 / fiber viewBox 128 170.67 768 640）
const COPPER_PATH =
  'M0 1024V280.121295h170.948101v-155.961705h165.811919V0h572.203564v124.15959h164.803445v155.961705h170.948101v743.878705H0z'
const FIBER_PATH = 'M128.11 170.67H896v640H679.49v-98.45H344.67v98.45H128v-640z'

function portNum(name: string): string {
  return name.match(/(\d+)$/)?.[1] ?? name
}

function fillClass(offline: boolean, up: boolean): string {
  if (offline) return 'owp-fill-off'
  return up ? 'owp-fill-up' : 'owp-fill-down'
}

function nowStamp(): string {
  const d = new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// ---- 视图与页面 ----

export type OwpView = 'admin' | 'download'
export type AdminPage = 'client' | 'apps' | 'docs' | 'network' | 'syslog' | 'settings'

const ADMIN_PAGES: { id: AdminPage; label: string; title?: string; desc: string; refresh?: boolean }[] = [
  { id: 'client', label: '客户端发布', desc: '院内自研 HIP 客户端从这里发布新版本；已安装客户端自动检查更新，无需重新下载。' },
  { id: 'apps', label: '应用商店管理', desc: '从官网下载安装包在此上架，供院内职工下载，避免下载到山寨软件。上架后立即出现在用户下载页（443）。' },
  { id: 'docs', label: '文档库', desc: '院内文档集中保管：网络设备 IP 配置记录、拓扑图、登记表等。文档仅管理面可见，个人电脑不留正本——集中存储随服务统一备份。支持在线预览：pdf/图片/文本直接打开，Word/Excel/PPT 自动转 PDF（首次预览需数秒转换）。' },
  { id: 'network', label: '网络监控', title: '网络设备监控', desc: 'SNMPv3 只读采集 6 台交换机/路由器：端口状态、协商速率与实时收发流量。点击端口登记用途与备注。', refresh: true },
  { id: 'syslog', label: '设备日志', desc: '网络设备 syslog 日志（UDP 514 接收，缺省查最近 24 小时、保留 30 天）。在网络设备上配置日志主机指向本服务器即可开始收集。', refresh: true },
  { id: 'settings', label: '安全设置', desc: '双因子验证、密保问题与会话超时。' },
]

export default function OpsWebPreview({ view, initialPage }: { view: OwpView; initialPage?: AdminPage }) {
  return view === 'admin' ? <AdminDemo initialPage={initialPage} /> : <DownloadDemo />
}

// ---- 后台管理：侧边栏外壳 + 五个页面 ----

function AdminDemo({ initialPage }: { initialPage?: AdminPage }) {
  const [page, setPage] = useState<AdminPage>(initialPage ?? 'apps')
  const [apps, setApps] = useState<MockApp[]>(MOCK_APPS)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [toast, setToast] = useState('')
  const meta = ADMIN_PAGES.find((p) => p.id === page)!
  const addApp = (app: MockApp) => {
    setApps((prev) => [app, ...prev])
    setUploadOpen(false)
    setToast('已上架，下载页立即可见：' + app.name)
    window.setTimeout(() => setToast(''), 2600)
  }
  return (
    <div className="owp-admin">
      <aside className="owp-side">
        <div className="owp-brand">
          院内运维工作台<i>发布 应用商店 文档库 网络与日志</i>
        </div>
        {ADMIN_PAGES.map((p) => (
          <button
            key={p.id}
            className={`owp-sidebtn${page === p.id ? ' is-on' : ''}`}
            onClick={() => setPage(p.id)}
          >
            {p.label}
          </button>
        ))}
        <div className="owp-side-foot">退出登录</div>
      </aside>
      <div className="owp-main">
        <div className="owp-page-head">
          <div>
            <h4>{meta.title ?? meta.label}</h4>
            <p>{meta.desc}</p>
          </div>
          {meta.refresh && (
            <button type="button" className="owp-refresh" aria-label="刷新数据">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
            </button>
          )}
        </div>
        {page === 'client' && <ClientDemo />}
        {page === 'apps' && <AppsDemo apps={apps} onOpenUpload={() => setUploadOpen(true)} />}
        {page === 'docs' && <DocsDemo />}
        {page === 'network' && <NetworkDemo />}
        {page === 'syslog' && <SyslogDemo />}
        {page === 'settings' && <SettingsDemo />}
        {toast && (
          <p className="owp-toast" role="status">{toast}</p>
        )}
      </div>
      {uploadOpen && <UploadModal onClose={() => setUploadOpen(false)} onUpload={addApp} />}
    </div>
  )
}

// 客户端发布（对齐真实侧边栏入口；版本记录为编造泛化样例）
function ClientDemo() {
  return (
    <>
      <p className="owp-count">已发布版本（{MOCK_CLIENT.length}）</p>
      <table className="owp-table">
        <thead>
          <tr>
            <th>版本</th><th>安装包</th><th>大小</th><th>发布时间</th><th>发布说明</th><th>状态</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_CLIENT.map((c) => (
            <tr key={c.v}>
              <td>v{c.v}</td>
              <td>
                <span className="owp-appcell">
                  <span className="owp-filechip" aria-hidden="true">EXE</span>
                  <span className="owp-appcell-body">
                    <span>{c.file}</span>
                  </span>
                </span>
              </td>
              <td>{c.size}</td>
              <td>{c.date}</td>
              <td className="owp-logmsg">{c.notes}</td>
              <td>
                {c.current ? <span className="owp-pill ok">当前版本</span> : <span className="owp-pill mute">历史版本</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AppsDemo({ apps, onOpenUpload }: { apps: MockApp[]; onOpenUpload: () => void }) {
  const listed = apps.filter((a) => a.published).length
  return (
    <>
      <div className="owp-toolbar">
        <span className="owp-input">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          搜索应用名
        </span>
        <span className="owp-select">
          全部分类
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </span>
        <button type="button" className="owp-btn" style={{ marginLeft: 'auto' }} onClick={onOpenUpload}>上传安装包</button>
      </div>
      <p className="owp-count">已上架应用（{listed}）</p>
      <table className="owp-table">
        <thead>
          <tr>
            <th>应用</th><th>分类</th><th>版本</th><th>大小</th><th>更新时间</th><th>上架</th><th aria-label="操作" />
          </tr>
        </thead>
        <tbody>
          {apps.map((a, i) => (
            <tr key={i}>
              <td>
                <span className="owp-appcell">
                  <span className="owp-filechip brand" aria-hidden="true">{a.name[0]}</span>
                  <span className="owp-appcell-body">
                    <span>{a.name}</span>
                    <span className="owp-filename">{a.fileName}</span>
                  </span>
                </span>
              </td>
              <td>{a.category}</td>
              <td>{a.version}</td>
              <td>{a.size}</td>
              <td>{a.updated}</td>
              <td><span className={`owp-toggle${a.published ? ' on' : ''}`} role="img" aria-label={a.published ? '已上架' : '未上架'} /></td>
              <td>
                <span className="owp-rowact">
                  <span className="owp-act">编辑</span>
                  <span className="owp-act danger">{a.published ? '下架并删除' : '删除'}</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function fileNameStem(name: string): string {
  return name.replace(/\.[^.]+$/, '')
}

function humanSize(n: number): string {
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB'
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB'
  return n + ' B'
}

function uploadStamp(): string {
  const d = new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// 上架新应用弹窗（镜像真实 LitefyAppsAdminPage 的 Dialog：两列字段 + 拖拽选文件 + 取消/上传并上架；
// 真实 exe 解析版本在演示中改为从文件名提取版本段；提交仅写前端 state）
export function UploadModal({ onClose, onUpload }: { onClose: () => void; onUpload: (app: MockApp) => void }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [version, setVersion] = useState('')
  const [officialUrl, setOfficialUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // 选文件后自动填信息（对齐真实行为：应用名=文件名去扩展名；版本在真实实现里由 exe 解析，
  // 演示改为从文件名提取数字版本段，取不到则保持空由人工填写）
  const pickFile = (f: File | null) => {
    setFile(f)
    if (!f) return
    setName(fileNameStem(f.name))
    const m = fileNameStem(f.name).match(/(\d+(?:\.\d+){1,3})/)
    if (m) setVersion(m[1])
  }

  const upload = () => {
    if (busy || !file) return
    if (!name.trim()) {
      setError('应用名必填')
      return
    }
    setError('')
    setBusy(true)
    window.setTimeout(() => {
      onUpload({
        name: name.trim(),
        category: category.trim() || '未分类',
        version: version.trim() || '—',
        size: humanSize(file.size),
        fileName: file.name,
        notes: notes.trim(),
        official: officialUrl.trim(),
        published: true,
        updated: uploadStamp(),
      })
    }, 500)
  }

  return (
    <div className="owp-dialog-root" role="dialog" aria-modal="true" aria-label="上架新应用">
      <div className="owp-dialog-card">
        <div className="owp-dialog-head">
          <h5>上架新应用</h5>
          <button type="button" className="owp-x" onClick={onClose} aria-label="关闭弹窗">
            <CloseX size={14} />
          </button>
        </div>
        <div className="owp-dialog-grid">
          <div className="owp-field">
            <label htmlFor="owp-up-name">应用名 <i aria-hidden="true">*</i></label>
            <input id="owp-up-name" className="owp-tinput" value={name} onChange={(e) => setName(e.target.value)} />
            <span className="owp-field-hint">如 微信</span>
          </div>
          <div className="owp-field">
            <label htmlFor="owp-up-cat">分类</label>
            <input id="owp-up-cat" className="owp-tinput" value={category} onChange={(e) => setCategory(e.target.value)} />
            <span className="owp-field-hint">如 办公 / 通讯 / 安全</span>
          </div>
          <div className="owp-field">
            <label htmlFor="owp-up-ver">版本</label>
            <input id="owp-up-ver" className="owp-tinput" value={version} onChange={(e) => setVersion(e.target.value)} />
            <span className="owp-field-hint">如 3.9.12</span>
          </div>
          <div className="owp-field">
            <label htmlFor="owp-up-url">来源官网</label>
            <input id="owp-up-url" className="owp-tinput" value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} />
            <span className="owp-field-hint">https://…（防山寨对照）</span>
          </div>
          <div className="owp-field owp-col-full">
            <label htmlFor="owp-up-notes">说明</label>
            <input id="owp-up-notes" className="owp-tinput" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <span className="owp-field-hint">用途说明，下载页展示</span>
          </div>
          <div className="owp-col-full">
            <div
              role="button"
              tabIndex={0}
              aria-label="选择安装包文件"
              className={`owp-dropzone${dragging ? ' is-dragging' : ''}`}
              onClick={(e) => { e.currentTarget.querySelector('input')?.click() }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.currentTarget.querySelector('input')?.click() }}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0] ?? null) }}
            >
              <input hidden type="file" accept=".exe,.msi,.zip" onChange={(e) => { pickFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
              {file ? (
                <span><b>{file.name}</b>　{humanSize(file.size)}</span>
              ) : '拖拽安装包到此处，或点击选择（.exe / .msi / .zip）；名称取文件名，exe 自动读版本与图标'}
            </div>
          </div>
        </div>
        {error && <p className="owp-callout" role="alert">{error}</p>}
        <div className="owp-dialog-foot">
          <button type="button" className="owp-btn ghost" onClick={onClose}>取消</button>
          <button type="button" className="owp-btn" disabled={busy || !file} onClick={upload}>
            {busy ? '上传中…' : '上传并上架'}
          </button>
        </div>
      </div>
    </div>
  )
}

function docExt(name: string): string {
  return name.split('.').pop()!.slice(0, 3).toUpperCase()
}

function DocsDemo() {
  return (
    <>
      <div className="owp-toolbar">
        <span className="owp-input">搜索文件名…</span>
        <span className="owp-input">分类：全部</span>
        <span className="owp-btn" style={{ marginLeft: 'auto' }}>上传文档</span>
      </div>
      <p className="owp-count">全部文档（{MOCK_DOCS.length}）</p>
      <table className="owp-table">
        <thead>
          <tr>
            <th>文档</th><th>分类</th><th>大小</th><th>更新时间</th><th aria-label="操作" />
          </tr>
        </thead>
        <tbody>
          {MOCK_DOCS.map((d) => (
            <tr key={d.name}>
              <td>
                <span className="owp-appcell">
                  <span className="owp-filechip" aria-hidden="true">{docExt(d.name)}</span>
                  <span className="owp-appcell-body">
                    <span>{d.title}</span>
                    <span className="owp-filename">{d.name}</span>
                  </span>
                </span>
              </td>
              <td>{d.category}</td>
              <td>{d.size}</td>
              <td>{d.updated}</td>
              <td>
                <span className="owp-rowact">
                  <span className="owp-act">预览</span>
                  <span className="owp-act">下载</span>
                  <span className="owp-act">更新</span>
                  <span className="owp-act danger">删除</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

type PortFilter = 'all' | 'up' | 'down'

// 分页栏（镜像真实 Pagination：右对齐「每页 + 大小 select + ‹ / 页码输入(可编辑) / of N / ›」）
function OwpPagination({ page, totalPages, pageSize, options, onPage, onSize }: {
  page: number
  totalPages: number
  pageSize: number
  options: number[]
  onPage: (p: number) => void
  onSize: (s: number) => void
}) {
  const uid = useId()
  const [draft, setDraft] = useState(String(page))
  const [seen, setSeen] = useState(page)
  if (seen !== page) {
    setSeen(page)
    setDraft(String(page))
  }
  const commit = () => {
    const n = Number(draft)
    if (Number.isInteger(n) && n >= 1 && n <= totalPages && n !== page) onPage(n)
    else setDraft(String(page))
  }
  return (
    <nav className="owp-pgn" aria-label="pagination">
      <label className="owp-pgn-label" htmlFor={uid}>每页</label>
      <select id={uid} className="owp-pgn-size" value={pageSize} onChange={(e) => onSize(Number(e.target.value))}>
        {options.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <div className="owp-pgn-actions">
        <button type="button" className="owp-pgn-nav" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="上一页">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <input
          type="text"
          inputMode="numeric"
          className="owp-pgn-input"
          aria-label={`跳转页码，1 到 ${totalPages}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') commit() }}
        />
        <span className="owp-pgn-total">of {totalPages}</span>
        <button type="button" className="owp-pgn-nav" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="下一页">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
    </nav>
  )
}

function NetworkDemo() {
  const [devices, setDevices] = useState<MockDevice[]>(MOCK_DEVICES)
  const [devIdx, setDevIdx] = useState(0)
  const [selPort, setSelPort] = useState<string | null>(null)
  const [filter, setFilter] = useState<PortFilter>('all')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const device = devices[devIdx]
  const copper = useMemo(() => device.ports.filter((p) => p.kind === 'copper'), [device])
  const fiber = useMemo(() => device.ports.filter((p) => p.kind === 'fiber'), [device])
  const odd = copper.filter((_, i) => i % 2 === 0)
  const even = copper.filter((_, i) => i % 2 === 1)
  const cols = Math.max(odd.length, even.length, 1)
  const upCount = device.ports.filter((p) => device.online && p.up).length
  const rows = device.ports.filter((p) => (filter === 'all' ? true : filter === 'up' ? p.up : !p.up))
  // 分页（镜像真实页：默认 10/页，选项 [10, 20]；切筛选/设备后页码 clamp 防越界）
  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  const curPage = Math.min(page, totalPages - 1)
  const pagedRows = rows.slice(curPage * rowsPerPage, (curPage + 1) * rowsPerPage)
  const selected = device.ports.find((p) => p.name === selPort) ?? null

  // 演示内保存：只写前端 state（真实页走服务端台账接口）
  const savePort = (name: string, next: { usage: string; mode: MockPort['mode'] | ''; vlan: string; note: string; by: string }) => {
    setDevices((prev) =>
      prev.map((d, i) =>
        i !== devIdx
          ? d
          : {
              ...d,
              ports: d.ports.map((p) => {
                if (p.name !== name) return p
                const act: MockHistory['act'] = p.history.length ? '修改' : '新建'
                return {
                  ...p,
                  usage: next.usage || undefined,
                  note: next.note || undefined,
                  mode: (next.mode || p.mode) as MockPort['mode'],
                  auto: false,
                  vlan: next.vlan,
                  history: [
                    {
                      t: nowStamp(),
                      act,
                      by: next.by || 'opsadmin',
                      detail: `链路模式=${next.mode || '未登记'}；VLAN=${next.vlan || '—'}；备注=${next.note || '—'}`,
                    },
                    ...p.history,
                  ],
                }
              }),
            },
      ),
    )
  }

  return (
    <>
      <div className="owp-devbtns" role="tablist" aria-label="切换设备">
        {devices.map((d, i) => (
          <button
            key={d.id}
            role="tab"
            aria-selected={i === devIdx}
            className={`owp-devbtn${i === devIdx ? ' is-on' : ''}`}
            onClick={() => {
              setDevIdx(i)
              setSelPort(null)
            }}
          >
            <i className={`owp-devdot${d.online ? ' ok' : ''}`} aria-hidden="true" />
            {d.sysName}
          </button>
        ))}
      </div>

      {/* 设备信息卡（镜像真实页：状态点 + 设备徽标 + 型号 / 管理 IP / 运行时长 / 端口数 / 最近采集） */}
      <div className="owp-devcard">
        <i className={`owp-devdot lg${device.online ? ' ok' : ''}`} aria-hidden="true" />
        <span className="owp-devlogo" aria-hidden="true">
          {device.id.startsWith('edge') ? 'RT' : device.id.startsWith('agg') ? 'CT' : 'SW'}
        </span>
        <div className="owp-devinfo">
          <strong>{device.sysName} ({device.vendor})</strong>
          <span>
            <i>型号：{device.model}</i>
            <i>管理 IP：{device.ip}</i>
            <i>运行时长：{device.uptime}</i>
            <i>端口：{upCount}/{device.ports.length} up</i>
            <i>最近采集：{device.online ? device.lastTry : '采集失败'}</i>
          </span>
        </div>
      </div>

      {/* 实时吞吐面板（镜像真实页：合计收发速率 + 已连接/总口数 + 最近刷新） */}
      <div className="owp-thru">
        <div className="owp-thru-head">
          <span>实时吞吐（全部端口合计）</span>
          <span className="owp-thru-refresh">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
            </svg>
            刷新
          </span>
        </div>
        {device.online ? (
          <>
            <div className="owp-thru-rates">
              <span>{device.thruIn}</span>
              <span>{device.thruOut}</span>
            </div>
            <div className="owp-thru-bar" role="img" aria-label={`已连接 ${upCount} / ${device.ports.length} 口`}>
              <i style={{ width: `${Math.round((upCount / device.ports.length) * 100)}%` }} />
            </div>
            <div className="owp-thru-foot">已连接 {upCount} 口 · 总共 {device.ports.length} 口 · 最近刷新 {device.thruAt}</div>
          </>
        ) : (
          <div className="owp-thru-err">{device.error}</div>
        )}
      </div>

      <div className="owp-net-head">
        <strong>端口信息</strong>
        <span className="owp-net-legend">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M12 11v5" /></svg>
          图示说明
        </span>
      </div>

      {/* 端口面板（同款 SVG 端口图形：奇数口号码在上、偶数口号码在下，SFP 组右移） */}
      <div className="owp-panel-wrap">
        <div className="owp-panel">
          <div className="owp-row" style={{ gridTemplateColumns: `repeat(${cols}, 32px)` }}>
            {odd.map((p) => (
              <PortCell
                key={p.name}
                p={p}
                fill={fillClass(!device.online, p.up)}
                numFirst
                onSelect={() => setSelPort(p.name)}
                active={selPort === p.name}
              />
            ))}
          </div>
          <div className="owp-row2">
            <div className="owp-row" style={{ gridTemplateColumns: `repeat(${cols}, 32px)` }}>
              {even.map((p) => (
                <PortCell
                  key={p.name}
                  p={p}
                  fill={fillClass(!device.online, p.up)}
                  onSelect={() => setSelPort(p.name)}
                  active={selPort === p.name}
                />
              ))}
            </div>
            {fiber.length > 0 && (
              <div className="owp-row owp-row-fiber" style={{ gridTemplateColumns: `repeat(${fiber.length}, 32px)` }}>
                {fiber.map((p) => (
                  <PortCell
                    key={p.name}
                    p={p}
                    fill={fillClass(!device.online, p.up)}
                    onSelect={() => setSelPort(p.name)}
                    active={selPort === p.name}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="owp-pfilter">
        <div className="owp-pfilter-field">
          <label className="owp-pfilter-label" htmlFor="owp-portfilter">端口</label>
          <select id="owp-portfilter" className="owp-select" value={filter} onChange={(e) => setFilter(e.target.value as PortFilter)}>
            <option value="all">所有端口</option>
            <option value="up">仅已连接</option>
            <option value="down">仅未连接</option>
          </select>
        </div>
        <span className="owp-pfilter-hint">悬停查看速率与流量，点击行在抽屉中查看与编辑备注；IP/绑定台账统一在文档库 Excel 保存</span>
      </div>

      <table className="owp-table">
        <thead>
          <tr>
            <th>端口</th><th>实时速率</th><th>协商速率</th><th>类型</th><th>属性</th><th>VLAN</th><th className="owp-th-note">备注</th>
          </tr>
        </thead>
        <tbody>
          {pagedRows.map((p) => (
            <tr
              key={p.name}
              className="owp-rowlink"
              tabIndex={0}
              aria-label={`${p.name}，点击查看登记`}
              onClick={() => setSelPort(p.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelPort(p.name)
                }
              }}
            >
              <td>
                <span className="owp-portname">
                  <svg
                    width={14}
                    height={12}
                    viewBox={p.kind === 'fiber' ? '128 170.67 768 640' : '0 0 1244 1024'}
                    aria-hidden="true"
                    className={`owp-svg ${fillClass(!device.online, p.up)}`}
                  >
                    <path d={p.kind === 'fiber' ? FIBER_PATH : COPPER_PATH} />
                  </svg>
                  {p.name}
                </span>
              </td>
              <td className="owp-rate"><span>{p.inBps}</span><span>{p.outBps}</span></td>
              <td>{p.speed}</td>
              <td className="owp-type"><b>{p.mode}</b>{p.auto && <i>自动</i>}</td>
              <td>{p.kind === 'fiber' ? '光口' : '电口'}</td>
              <td>{p.vlan ? <span className={`owp-pill ${p.mode === 'ACCESS' ? 'ok' : 'mute'}`}>VLAN {p.vlan}</span> : <span className="owp-pill mute">—</span>}</td>
              <td className="owp-note">{p.note ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <OwpPagination
        page={curPage + 1}
        totalPages={totalPages}
        pageSize={rowsPerPage}
        options={[10, 20]}
        onPage={(v) => setPage(v - 1)}
        onSize={(s) => {
          setRowsPerPage(s)
          setPage(0)
        }}
      />

      {selected && (
        <PortDrawer
          key={`${devIdx}:${selected.name}`}
          device={device}
          port={selected}
          onClose={() => setSelPort(null)}
          onSave={(next) => savePort(selected.name, next)}
        />
      )}
    </>
  )
}

// 端口登记抽屉（镜像真实页：用途 / 链路模式 / VLAN / 备注 / 操作人 + 变更时间线；保存只写演示 state）
function PortDrawer({
  device,
  port,
  onClose,
  onSave,
}: {
  device: MockDevice
  port: MockPort
  onClose: () => void
  onSave: (next: { usage: string; mode: MockPort['mode'] | ''; vlan: string; note: string; by: string }) => void
}) {
  const [usage, setUsage] = useState(port.usage ?? '')
  const [mode, setMode] = useState<MockPort['mode'] | ''>(port.history.length ? port.mode : '')
  const [vlan, setVlan] = useState(port.vlan)
  const [note, setNote] = useState(port.note ?? '')
  const [by, setBy] = useState('opsadmin')

  // 真实 Drawer：Esc / 点击遮罩关闭（dialog onCancel 经 onOpenChange 转发 onClose）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="owp-drawer-mask" onClick={onClose} aria-hidden="true" />
      <aside className="owp-drawer" role="dialog" aria-label={`${port.name} 端口登记`}>
      <div className="owp-drawer-head">
        <div className="owp-drawer-title">
          <strong>{port.name}</strong>
          <span>{device.sysName} · {device.model}</span>
        </div>
        <button type="button" className="owp-x" onClick={onClose} aria-label="关闭抽屉">
          <CloseX size={14} />
        </button>
      </div>
      <div className="owp-drawer-status">
        <span className={`owp-pill ${port.up ? 'ok' : 'mute'}`}>{port.up ? '链路 up' : '未连接'}</span>
        <span>{port.kind === 'fiber' ? '光口' : '电口'}</span>
        <span>速率 {port.up ? port.speed : '—'}</span>
        <span className="owp-drawer-flow">{port.inBps} / {port.outBps}</span>
      </div>

      <div className="owp-field">
        <label htmlFor="owp-f-usage">用途</label>
        <input id="owp-f-usage" className="owp-tinput" value={usage} onChange={(e) => setUsage(e.target.value)} placeholder="如：二楼护士站内网、上级核心交换机" />
      </div>
      <div className="owp-field">
        <span className="owp-field-label">链路模式</span>
        <div className="owp-seg" role="radiogroup" aria-label="链路模式">
          {([['', '未登记'], ['ACCESS', 'ACCESS'], ['TRUNK', 'TRUNK']] as const).map(([v, label]) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={mode === v}
              className={`owp-segbtn${mode === v ? ' is-on' : ''}`}
              onClick={() => setMode(v)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="owp-field">
        <label htmlFor="owp-f-vlan">VLAN</label>
        <input id="owp-f-vlan" className="owp-tinput" value={vlan} onChange={(e) => setVlan(e.target.value)} placeholder="如：20 或 10,20,30" />
      </div>
      <div className="owp-field">
        <label htmlFor="owp-f-note">备注</label>
        <textarea id="owp-f-note" className="owp-tarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="配线架编号、对端设备、变更原因等" />
      </div>
      <div className="owp-field">
        <label htmlFor="owp-f-by">操作人</label>
        <input id="owp-f-by" className="owp-tinput" value={by} onChange={(e) => setBy(e.target.value)} />
        <span className="owp-field-hint">缺省取当前登录账户</span>
      </div>
      <div className="owp-saverow">
        <button type="button" className="owp-btn" onClick={() => onSave({ usage, mode, vlan, note, by })}>保存</button>
        <span>只保存人工登记，不影响采集数据</span>
      </div>

      <div className="owp-hist">
        <span className="owp-hist-title">变更时间线（{port.history.length}）</span>
        <ul>
          {port.history.map((h, i) => (
            <li key={i}>
              <i className={`owp-hist-dot${h.act === '新建' ? ' new' : ''}`} aria-hidden="true" />
              <div className="owp-hist-body">
                <span className="owp-hist-line">
                  <span className="owp-hist-t">{h.t}</span>
                  <b>{h.act}</b>
                  <span>操作人：{h.by}</span>
                </span>
                {h.detail && <span className="owp-hist-detail">{h.detail}</span>}
              </div>
            </li>
          ))}
          {port.history.length === 0 && <li className="owp-hist-empty">暂无人工登记</li>}
        </ul>
      </div>
    </aside>
    </>
  )
}

function SyslogDemo() {
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(50)
  // 分页（镜像真实页：默认 50/页，选项 [20, 50, 100]）
  const totalPages = Math.max(1, Math.ceil(MOCK_LOGS.length / rowsPerPage))
  const curPage = Math.min(page, totalPages - 1)
  const pagedLogs = MOCK_LOGS.slice(curPage * rowsPerPage, (curPage + 1) * rowsPerPage)
  return (
    <>
      <div className="owp-toolbar">
        <span className="owp-select">
          全部主机
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </span>
        <span className="owp-select">
          全部级别
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </span>
        <span className="owp-input">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          关键字搜索
        </span>
        <span className="owp-autoref">
          <span className="owp-toggle on" role="img" aria-label="自动刷新已开启" />
          自动刷新
          <span className="owp-autoref-at">刷新于 14:53:36</span>
        </span>
      </div>
      <table className="owp-table">
        <thead>
          <tr>
            <th>时间</th><th>设备</th><th>级别</th><th>标签</th><th>消息</th>
          </tr>
        </thead>
        <tbody>
          {pagedLogs.map((l, i) => (
            <tr key={i}>
              <td>{l.t}</td>
              <td>
                <span className="owp-appcell">
                  <span className="owp-appcell-body">
                    <span>{l.host}</span>
                    <span className="owp-filename">{l.ip}</span>
                  </span>
                </span>
              </td>
              <td>
                <span className={`owp-pill ${SEV_CLASS[l.sev] ?? 'mute'}`}>{SEV_TEXT[l.sev] ?? l.sev}</span>
              </td>
              <td>{l.tag ? <span className="owp-logtag">{l.tag}</span> : <span className="owp-logtag">—</span>}</td>
              <td className="owp-logmsg">{l.msg}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <OwpPagination
        page={curPage + 1}
        totalPages={totalPages}
        pageSize={rowsPerPage}
        options={[20, 50, 100]}
        onPage={(v) => setPage(v - 1)}
        onSize={(s) => {
          setRowsPerPage(s)
          setPage(0)
        }}
      />
    </>
  )
}

function SettingsDemo() {
  return (
    <div className="owp-set">
      <section className="owp-set-row">
        <div className="owp-set-info">
          <h5>双因子验证</h5>
          <p>开启后登录除密码外还需第二道验证（验证器动态码或密保问题）。验证器与密保问题在下方各自独立设置，任一就绪开关即为开；关闭将同时解除两者。</p>
        </div>
        <div className="owp-set-ctrl">
          <span className="owp-set-togglerow">
            <span className="owp-toggle" role="img" aria-label="双因子验证未开启" />
            <span className="owp-set-state">未开启</span>
          </span>
        </div>
      </section>
      <section className="owp-set-row">
        <div className="owp-set-info">
          <h5>验证器（TOTP）</h5>
          <p>Microsoft Authenticator 等验证器 App 的 6 位动态码（SHA1/6 位/30 秒）。换手机或离职交接可更换；彻底丢失无法登录时请联系管理员执行 -cleartotp。</p>
        </div>
        <div className="owp-set-ctrl">
          <p className="owp-set-note">未绑定。绑定后登录第二步默认输入验证器动态码。</p>
          <span className="owp-btn">绑定验证器</span>
        </div>
      </section>
      <section className="owp-set-row">
        <div className="owp-set-info">
          <h5>密保问题</h5>
          <p>独立的第二验证方式：仅设密保也可开启双因子（登录第二步答密保问题）。设 2 问，登录时随机出其中 1 问；答案保存后不可回看，请务必记牢。</p>
        </div>
        <div className="owp-set-ctrl">
          <p className="owp-set-note">尚未设置。</p>
          <input className="owp-tinput" placeholder="问题 1" aria-label="问题 1" />
          <span className="owp-field-hint">如：您的小学在哪里就读？</span>
          <input className="owp-tinput" placeholder="答案 1" aria-label="答案 1" />
          <input className="owp-tinput" placeholder="问题 2" aria-label="问题 2" />
          <span className="owp-field-hint">如：您第一辆自行车是什么颜色？</span>
          <input className="owp-tinput" placeholder="答案 2" aria-label="答案 2" />
          <span className="owp-btn ghost">保存密保问题</span>
        </div>
      </section>
      <section className="owp-set-row">
        <div className="owp-set-info">
          <h5>会话超时</h5>
          <p>无操作超过该时长后需重新登录；页面持续操作会自动顺延，不会中途掉线。</p>
        </div>
        <div className="owp-set-ctrl">
          <span className="owp-field-hint">超时分钟数</span>
          <input className="owp-tinput" defaultValue="1440" aria-label="超时分钟数" />
        </div>
      </section>
    </div>
  )
}

// ---- 分发页：逐块镜像真实 LitefyDownloadPage（/litefy/download） ----

function DownloadDemo() {
  const [cat, setCat] = useState('全部')
  // 分发页只出现已上架的安装软件（zip 不参与分类 tab，镜像真实分流逻辑）
  const installers = useMemo(() => MOCK_APPS.filter((a) => a.published), [])
  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(installers.map((a) => a.category)))],
    [installers],
  )
  const shown = useMemo(
    () => (cat === '全部' ? installers : installers.filter((a) => a.category === cat)),
    [cat, installers],
  )

  return (
    <div className="owp-dlp">
      {/* 顶栏（真实页 sticky header） */}
      <header className="owp-dlp-top">
        <span className="owp-dlp-shield" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 3 4.5 6v5c0 4.6 3.1 8.4 7.5 10 4.4-1.6 7.5-5.4 7.5-10V6L12 3Z" />
            <path d="M9 11.5 11.2 14 15 9.8" />
          </svg>
        </span>
        <div className="owp-dlp-brand">
          <strong>院内应用商店</strong>
          <span>官方渠道 · 信息科维护</span>
        </div>
      </header>

      {/* HIP 客户端 hero（真实页 bg-primary 品牌块） */}
      <section className="owp-dlp-hero">
        <div className="owp-dlp-hero-l">
          <span className="owp-dlp-kicker">院内自研 · 信息科发布</span>
          <h3>HIP 客户端</h3>
          <p>
            最新版本 <b>v{LATEST.version}</b>　{LATEST.notes}
            <i>发布于 {LATEST.date} · 已安装客户端自动升级，无需重新下载</i>
          </p>
        </div>
        <div className="owp-dlp-hero-r">
          <span className="owp-btn">下载客户端</span>
          <span className="owp-dlp-note">Windows 安装包 · 下载后运行即可</span>
        </div>
      </section>

      <main className="owp-dlp-main">
        {/* 常用软件货架 */}
        <section>
          <h4>常用软件</h4>
          <p className="owp-dlp-sub">全部从官方渠道下载后院内代存，安装包与来源官网可对照验证。</p>
          <div className="owp-dlp-tabs" role="tablist" aria-label="应用分类">
            {categories.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={c === cat}
                className={`owp-dlp-tab${c === cat ? ' is-on' : ''}`}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <ul className="owp-dlp-shelf">
            {shown.map((a) => (
              <li key={a.name}>
                <span className="owp-dlp-icon" aria-hidden="true">{a.name[0]}</span>
                <div className="owp-dlp-item">
                  <span className="owp-dlp-name">
                    {a.name} <i>v{a.version}</i> <em>{a.category}</em>
                  </span>
                  <span className="owp-dlp-desc">{a.notes}</span>
                  <span className="owp-dlp-meta">
                    {a.fileName} · {a.size} · 来源：{a.official}
                  </span>
                </div>
                <span className="owp-btn">下载</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 压缩包工具（与安装软件分开，避免误当成可安装软件） */}
        <section>
          <h4>压缩包工具</h4>
          <p className="owp-dlp-sub">免安装的绿色工具与资源包，下载后解压使用，不是安装程序。</p>
          <ul className="owp-dlp-shelf">
            {MOCK_ARCHIVES.map((a) => (
              <li key={a.name}>
                <span className="owp-dlp-icon owp-dlp-icon-zip" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <rect x="3" y="4" width="18" height="4" rx="1" />
                    <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
                    <path d="M10 12h4" />
                  </svg>
                </span>
                <div className="owp-dlp-item">
                  <span className="owp-dlp-name">
                    {a.name} <i>v{a.version}</i> <em>压缩包</em> <em>{a.category}</em>
                  </span>
                  <span className="owp-dlp-desc">{a.notes}</span>
                  <span className="owp-dlp-meta">
                    {a.fileName} · {a.size} · 来源：{a.official}
                  </span>
                </div>
                <span className="owp-btn">下载</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 客户端历史安装包（dist 域） */}
        <section>
          <h4>客户端安装包</h4>
          <p className="owp-dlp-sub">新用户手动安装用；已安装用户无需下载，客户端会自动更新。</p>
          <ul className="owp-dlp-dist">
            {MOCK_DIST.map((f) => (
              <li key={f.name}>
                <a>{f.name}</a>
                <span className="owp-pill mute">{f.ext}</span>
                <span>{f.size} · {f.date}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="owp-dlp-foot">本站安装包均从官方渠道下载并存档，仅供院内工作使用</footer>
    </div>
  )
}

// ---- 端口格子：同款 SVG 图形路径，端口号上排在上、下排在下 ----

function PortCell({
  p,
  fill,
  numFirst,
  onSelect,
  active,
}: {
  p: MockPort
  fill: string
  numFirst?: boolean
  onSelect: () => void
  active: boolean
}) {
  const num = <span className="owp-num">{portNum(p.name)}</span>
  return (
    <button
      type="button"
      aria-label={p.name}
      onClick={onSelect}
      className={`owp-cell${numFirst ? ' num-first' : ''}${active ? ' is-active' : ''}`}
      title={p.name}
    >
      {numFirst && num}
      <svg
        width={28}
        height={24}
        viewBox={p.kind === 'fiber' ? '128 170.67 768 640' : '0 0 1244 1024'}
        aria-hidden="true"
        className={`owp-svg ${fill}`}
      >
        <path d={p.kind === 'fiber' ? FIBER_PATH : COPPER_PATH} />
      </svg>
      {!numFirst && num}
    </button>
  )
}
