// 公卫体检 Demo 的数据层（纯 TS，无 JSX）：居民档案 / 体检记录 / 体检报告 / 检验结果 / 统计快照 + 纯函数。
// 逐项移植自 hip-client packages/public-health（checkup + chis + stats）的业务语义；
// 机构、居民、身份证号、电话全部为编造样例（990000 前缀的占位身份证），不连院内服务。

export type Sex = '男' | '女'

/** 演示年度与"当天"（固定值，静态产物任何时间打开都能看到同一批样例） */
export const DEMO_YEAR = 2026
export const DEMO_TODAY = '2026-12-20'
/** 通知登记写入的"当前时刻"（14 位 yyyyMMddHHmmss） */
export const DEMO_NOW_STAMP = 20261220101500

export const CLINIC = '示例社区卫生服务中心'
export const CLINIC_PHONE = '0000-0000000'
export const CLINIC_ADDRESS = '示例街道健康路 1 号'

// ---------------------------------------------------------------------------
// 区域网格（编造村名）
// ---------------------------------------------------------------------------

export interface Region {
  code: string
  label: string
}

export const REGIONS: Region[] = [
  { code: 'G01', label: '东和村' },
  { code: 'G02', label: '西塘村' },
  { code: 'G03', label: '南溪村' },
  { code: 'G04', label: '北岭村' },
  { code: 'G05', label: '新丰村' },
  { code: 'G06', label: '石桥村' },
  { code: 'G07', label: '柳岸村' },
  { code: 'G08', label: '清河村' },
]

export function regionLabel(code?: string): string | undefined {
  return REGIONS.find((r) => r.code === code)?.label
}

/** 网格地址：已知编码翻译成村名，未知编码原样回退 */
export function regionLabelOrCode(code?: string): string {
  if (!code) return '-'
  return regionLabel(code) ?? code
}

// ---------------------------------------------------------------------------
// 时间戳工具
// ---------------------------------------------------------------------------

/** 'yyyy-MM-dd HH:mm' → 14 位 yyyyMMddHHmmss 数字时间戳（解析失败返回 0） */
export function toStamp(text: string): number {
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!m) return 0
  return Number(`${m[1]}${m[2]}${m[3]}${m[4]}${m[5]}${m[6] ?? '00'}`)
}

/** 14 位数字时间戳 → 'yyyy-MM-dd HH:mm' */
export function formatStamp(value?: number): string {
  if (!value) return '-'
  const s = String(value).padEnd(14, '0')
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(8, 10)}:${s.slice(10, 12)}`
}

/** 14 位数字时间戳 → 'yyyy-MM-dd' */
export function dayKeyOf(value?: number): string {
  if (!value) return ''
  const s = String(value)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 'yyyy-MM-dd' → 'yyyy-MM-dd 周X' */
export function dayLabelOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return day
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()] ?? ''
  return `${day} ${weekday}`
}

// ---------------------------------------------------------------------------
// 居民档案
// ---------------------------------------------------------------------------

export interface Resident {
  phrId: string
  name: string
  sex: Sex
  /** yyyy-MM-dd */
  birth: string
  idCard: string
  mobile: string
  contactPhone: string
  regionCode: string
}

const pad = (n: number, len: number): string => String(n).padStart(len, '0')

function person(seq: number, name: string, sex: Sex, birth: string, regionCode: string): Resident {
  const digits = birth.replaceAll('-', '')
  return {
    phrId: `P${pad(seq, 4)}`,
    name,
    sex,
    birth,
    regionCode,
    // 990000 不是真实行政区划代码：占位身份证（18 位），避免出现任何真实证件号
    idCard: `990000${digits}${pad(seq, 4)}`,
    mobile: `1380000${pad(seq, 4)}`,
    contactPhone: `1390000${pad(seq, 4)}`,
  }
}

/** 初始在管居民（P0001–P0034） */
export const INITIAL_RESIDENTS: Resident[] = [
  person(1, '陈桂芳', '女', '1956-03-12', 'G01'),
  person(2, '林德明', '男', '1951-07-25', 'G01'),
  person(3, '黄秀英', '女', '1958-11-03', 'G02'),
  person(4, '郑国强', '男', '1949-05-18', 'G02'),
  person(5, '王玉兰', '女', '1954-09-30', 'G03'),
  person(6, '刘志远', '男', '1952-01-22', 'G03'),
  person(7, '李美珍', '女', '1960-06-14', 'G04'),
  person(8, '张永康', '男', '1948-12-09', 'G04'),
  person(9, '蔡晓东', '男', '1957-04-27', 'G05'),
  person(10, '周淑华', '女', '1953-08-16', 'G05'),
  person(11, '吴建平', '男', '1950-10-05', 'G06'),
  person(12, '许丽娟', '女', '1959-02-19', 'G06'),
  person(13, '何树森', '男', '1947-11-28', 'G07'),
  person(14, '苏月娥', '女', '1955-07-07', 'G07'),
  person(15, '郭海生', '男', '1952-09-13', 'G08'),
  person(16, '谢小燕', '女', '1961-01-31', 'G08'),
  person(17, '洪文彬', '男', '1954-04-08', 'G01'),
  person(18, '邱秋菊', '女', '1958-08-22', 'G02'),
  person(19, '曾宪明', '男', '1946-06-30', 'G03'),
  person(20, '赖秀珍', '女', '1953-03-17', 'G04'),
  person(21, '范志刚', '男', '1951-12-01', 'G05'),
  person(22, '彭雪梅', '女', '1957-10-24', 'G06'),
  person(23, '董木生', '男', '1949-02-11', 'G07'),
  person(24, '叶青青', '女', '1962-05-06', 'G08'),
  person(25, '钟德发', '男', '1955-09-19', 'G01'),
  person(26, '廖春红', '女', '1960-12-12', 'G02'),
  person(27, '卢建华', '男', '1950-07-02', 'G03'),
  person(28, '姚金凤', '女', '1956-11-15', 'G04'),
  person(29, '温志明', '男', '1953-05-26', 'G05'),
  person(30, '龚秀兰', '女', '1959-04-03', 'G06'),
  person(31, '万国华', '男', '1948-08-08', 'G07'),
  person(32, '石玉珍', '女', '1957-02-14', 'G08'),
  person(33, '谭木林', '男', '1952-10-10', 'G01'),
  person(34, '向小丽', '女', '1961-07-20', 'G02'),
]

/** HIS 里尚未同步到体检名单的居民：在「同步数据」弹窗里按村或按身份证同步后进入通知名单 */
export const SYNC_POOL: Resident[] = [
  person(35, '汪德胜', '男', '1954-06-18', 'G01'),
  person(36, '唐美华', '女', '1958-03-09', 'G01'),
  person(37, '冯国平', '男', '1949-11-06', 'G02'),
  person(38, '蒋桂香', '女', '1956-05-23', 'G02'),
  person(39, '韩长贵', '男', '1951-02-28', 'G03'),
  person(40, '杨细妹', '女', '1960-09-15', 'G08'),
]

/** 按 DEMO_YEAR 计算的周岁年龄 */
export function ageOf(resident: Resident): number {
  const [y, m, d] = resident.birth.split('-').map(Number)
  const [ty, tm, td] = DEMO_TODAY.split('-').map(Number)
  if (!y || !m || !d || !ty || !tm || !td) return 0
  let age = ty - y
  if (tm < m || (tm === m && td < d)) age -= 1
  return age
}

// ---------------------------------------------------------------------------
// 体检记录（模拟服务端体检表：check_date → health_check → summary / print_count）
// ---------------------------------------------------------------------------

export type ExamStatus = 'registered' | 'completed' | 'cancelled'

export interface ExamRecord {
  id: number
  phrId: string
  year: number
  /** 体检日期（通知登记写入的 14 位时间戳） */
  checkDate?: number
  /** HIS 体检编码（关联 HIS 体检报告后回写） */
  healthCheck?: string
  /** 体检总结（打印弹层内手写或 AI 生成） */
  summary?: string
  /** registered = 已登记待关联；completed = 已关联；cancelled = 已取消登记（回通知名单） */
  status: ExamStatus
  printCount: number
  /** 已关联检验报告（打印册出检验页） */
  hasLis: boolean
}

function rec(
  id: number,
  phrId: string,
  year: number,
  checkDateTime: string,
  opts: { healthCheck?: string; printCount?: number; hasLis?: boolean; status?: ExamStatus } = {},
): ExamRecord {
  return {
    id,
    phrId,
    year,
    checkDate: toStamp(checkDateTime),
    healthCheck: opts.healthCheck,
    status: opts.status ?? (opts.healthCheck ? 'completed' : 'registered'),
    printCount: opts.printCount ?? 0,
    hasLis: opts.hasLis ?? false,
  }
}

/** 初始体检记录：2026 年 14 条已关联（打印报告）+ 5 条待关联（关联报告）；2025 年 6 条历史 */
export const INITIAL_RECORDS: ExamRecord[] = [
  // 2026-12-20 已登记、待关联
  rec(1, 'P0001', DEMO_YEAR, '2026-12-20 09:12'),
  rec(2, 'P0002', DEMO_YEAR, '2026-12-20 09:20'),
  rec(3, 'P0003', DEMO_YEAR, '2026-12-20 09:31'),
  rec(4, 'P0004', DEMO_YEAR, '2026-12-20 09:42'),
  // 2026-12-20 已关联
  rec(5, 'P0005', DEMO_YEAR, '2026-12-20 08:05', { healthCheck: 'TJ20261220001', printCount: 1, hasLis: true }),
  rec(6, 'P0006', DEMO_YEAR, '2026-12-20 08:12', { healthCheck: 'TJ20261220002' }),
  rec(7, 'P0007', DEMO_YEAR, '2026-12-20 08:20', { healthCheck: 'TJ20261220003', hasLis: true }),
  // 2026-12-19
  rec(8, 'P0008', DEMO_YEAR, '2026-12-19 09:05', { healthCheck: 'TJ20261219001', printCount: 2, hasLis: true }),
  rec(9, 'P0009', DEMO_YEAR, '2026-12-19 09:18', { healthCheck: 'TJ20261219002', printCount: 1 }),
  rec(10, 'P0010', DEMO_YEAR, '2026-12-19 09:26', { healthCheck: 'TJ20261219003', hasLis: true }),
  rec(11, 'P0011', DEMO_YEAR, '2026-12-19 09:47', { healthCheck: 'TJ20261219004', hasLis: true }),
  // 2026-12-18
  rec(12, 'P0012', DEMO_YEAR, '2026-12-18 08:52', { healthCheck: 'TJ20261218001', printCount: 1, hasLis: true }),
  rec(13, 'P0013', DEMO_YEAR, '2026-12-18 09:14', { healthCheck: 'TJ20261218002' }),
  rec(14, 'P0014', DEMO_YEAR, '2026-12-18 09:36', { healthCheck: 'TJ20261218003', hasLis: true }),
  // 2026-12-17 / 12-16 / 12-15 / 12-10
  rec(15, 'P0015', DEMO_YEAR, '2026-12-17 08:40', { healthCheck: 'TJ20261217001', printCount: 1, hasLis: true }),
  rec(16, 'P0016', DEMO_YEAR, '2026-12-17 09:02', { healthCheck: 'TJ20261217002', hasLis: true }),
  rec(17, 'P0017', DEMO_YEAR, '2026-12-16 09:22', { healthCheck: 'TJ20261216001' }),
  rec(18, 'P0018', DEMO_YEAR, '2026-12-15 10:05'),
  rec(19, 'P0019', DEMO_YEAR, '2026-12-10 09:15', { healthCheck: 'TJ20261210001', printCount: 1, hasLis: true }),
  // 2025 年历史
  rec(20, 'P0020', DEMO_YEAR - 1, '2025-12-18 09:10', { healthCheck: 'TJ20251218001', printCount: 1, hasLis: true }),
  rec(21, 'P0021', DEMO_YEAR - 1, '2025-12-17 09:30', { healthCheck: 'TJ20251217001', printCount: 1, hasLis: true }),
  rec(22, 'P0022', DEMO_YEAR - 1, '2025-12-16 10:00', { healthCheck: 'TJ20251216001' }),
  rec(23, 'P0023', DEMO_YEAR - 1, '2025-12-15 09:50', { healthCheck: 'TJ20251215001', printCount: 1, hasLis: true }),
  rec(24, 'P0024', DEMO_YEAR - 1, '2025-12-15 10:20', { healthCheck: 'TJ20251215002' }),
  rec(25, 'P0025', DEMO_YEAR - 1, '2025-12-12 09:05', { healthCheck: 'TJ20251212001', hasLis: true }),
]

// ---------------------------------------------------------------------------
// 关联报告抽屉：HIS 上的体检报告候选（模拟 HIS 体检接口返回）
// ---------------------------------------------------------------------------

export interface HisReportOption {
  healthCheck: string
  personName: string
  birthday: string
  regionCode: string
}

export function hisReportsOf(record: ExamRecord, resident: Resident): HisReportOption[] {
  const day = dayKeyOf(record.checkDate).replaceAll('-', '')
  const base = pad(record.id, 3)
  return [
    {
      healthCheck: `TJ${day}${base}`,
      personName: resident.name,
      birthday: resident.birth,
      regionCode: resident.regionCode,
    },
    {
      healthCheck: `TJ${record.year - 1}1215${base}`,
      personName: resident.name,
      birthday: resident.birth,
      regionCode: resident.regionCode,
    },
  ]
}

// ---------------------------------------------------------------------------
// 体检报告数据（健康体检表 + 辅助检查 + 体检总结异常清单）
// ---------------------------------------------------------------------------

export interface ExamReportData {
  sex: Sex
  checkDate: string
  doctorName: string
  height: number
  weight: number
  bmi: number
  temperature: number
  pulse: number
  breathe: number
  sbpR: number
  dbpR: number
  sbpL: number
  dbpL: number
  waistline: number
  fbs: number
  pbs: string
  leftEye: string
  rightEye: string
  recLeftEye: string
  recRightEye: string
  hearing: string
  skin: string
  sclera: string
  lymphNode: string
  barrelChest: string
  breathSound: string
  rales: string
  heartRhythm: string
  heartMurmur: string
  tenderness: string
  mass: string
  hepatomegaly: string
  splenomegaly: string
  ascites: string
  legEdema: string
  dorsalisPulse: string
  bText: string
  ecgText: string
  phyCode: string
  labCode: string
  auxCode: string
}

/** 体检表选项字典（镜像 hip-client chis/report/checkup-options.ts 的 key → 文案） */
export const EXAM_OPTIONS = {
  hearing: [
    { key: '1', label: '听见' },
    { key: '2', label: '听不清' },
  ],
  skin: [
    { key: '1', label: '正常' },
    { key: '2', label: '潮红' },
    { key: '3', label: '苍白' },
    { key: '4', label: '发绀' },
    { key: '5', label: '黄染' },
    { key: '6', label: '色素沉着' },
    { key: '7', label: '其他' },
  ],
  sclera: [
    { key: '1', label: '正常' },
    { key: '2', label: '黄染' },
    { key: '3', label: '充血' },
  ],
  lymphNode: [
    { key: '1', label: '未触及' },
    { key: '2', label: '锁骨上' },
    { key: '3', label: '腋窝' },
    { key: '4', label: '其他' },
  ],
  barrelChest: [
    { key: '1', label: '否' },
    { key: '2', label: '是' },
  ],
  breathSound: [
    { key: '1', label: '正常' },
    { key: '2', label: '异常' },
  ],
  rales: [
    { key: '1', label: '无' },
    { key: '2', label: '干罗音' },
    { key: '3', label: '湿罗音' },
  ],
  heartRhythm: [
    { key: '1', label: '齐' },
    { key: '2', label: '不齐' },
    { key: '3', label: '绝对不齐' },
  ],
  heartMurmur: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  tenderness: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  mass: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  hepatomegaly: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  splenomegaly: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  ascites: [
    { key: '1', label: '无' },
    { key: '2', label: '有' },
  ],
  legEdema: [
    { key: '1', label: '无' },
    { key: '2', label: '单侧' },
    { key: '3', label: '双侧' },
  ],
  dorsalisPulse: [
    { key: '1', label: '未触及' },
    { key: '2', label: '触及双侧对称' },
    { key: '3', label: '触及右侧减弱或消失' },
    { key: '4', label: '触及左侧减弱或消失' },
    { key: '5', label: '触及双侧减弱或消失' },
  ],
} as const

export type ExamOptionKey = keyof typeof EXAM_OPTIONS

export function optionLabel(key: ExamOptionKey, value: string): string {
  return EXAM_OPTIONS[key].find((o) => o.key === value)?.label ?? '—'
}

/** 按记录生成一份像样的体检报告数据：三种形态轮流出现（正常 / 血压偏高+脂肪肝 / 血糖偏高+超重） */
export function buildReport(record: ExamRecord, resident: Resident): ExamReportData {
  const variant = record.id % 3
  const base: ExamReportData = {
    sex: resident.sex,
    checkDate: dayKeyOf(record.checkDate),
    doctorName: '刘医生',
    height: 160,
    weight: 56.6,
    bmi: 22.1,
    temperature: 36.5,
    pulse: 76,
    breathe: 18,
    sbpR: 126,
    dbpR: 80,
    sbpL: 122,
    dbpL: 78,
    waistline: 78,
    fbs: 5.4,
    pbs: '',
    leftEye: '4.8',
    rightEye: '4.9',
    recLeftEye: '5.0',
    recRightEye: '5.0',
    hearing: '1',
    skin: '1',
    sclera: '1',
    lymphNode: '1',
    barrelChest: '1',
    breathSound: '1',
    rales: '1',
    heartRhythm: '1',
    heartMurmur: '1',
    tenderness: '1',
    mass: '1',
    hepatomegaly: '1',
    splenomegaly: '1',
    ascites: '1',
    legEdema: '1',
    dorsalisPulse: '2',
    bText: '',
    ecgText: '',
    phyCode: '1',
    labCode: '1',
    auxCode: '1',
  }
  if (variant === 0) return base
  if (variant === 1) {
    return {
      ...base,
      height: 165,
      weight: 74,
      bmi: 27.2,
      temperature: 36.7,
      pulse: 82,
      breathe: 19,
      sbpR: 152,
      dbpR: 94,
      sbpL: 148,
      dbpL: 92,
      waistline: 96,
      fbs: 5.9,
      bText: '轻度脂肪肝，胆囊、胰、脾未见明显异常',
      ecgText: '窦性心律，左心室高电压',
      labCode: '99',
    }
  }
  return {
    ...base,
    height: 158,
    weight: 71.4,
    bmi: 28.6,
    temperature: 36.4,
    pulse: 56,
    sbpR: 134,
    dbpR: 84,
    sbpL: 130,
    dbpL: 82,
    waistline: 92,
    fbs: 7.3,
    pbs: '12.4',
    ecgText: '窦性心动过缓（56 次/分）',
    labCode: '99',
    auxCode: '99',
  }
}

export interface AbnormalItem {
  itemName: string
  resultValue: string
  refRange: string
}

/** 体检总结的异常清单：检验 H/L 项 + 彩超/心电图阳性所见 + 血压/BMI/血糖/腰围异常（镜像 hip-client 收口逻辑） */
export function collectAbnormalItems(report: ExamReportData, assays: AssayEntry[]): AbnormalItem[] {
  const out: AbnormalItem[] = []
  for (const assay of assays) {
    for (const item of assay.items) {
      if (item.hint) out.push({ itemName: item.name, resultValue: item.value, refRange: `${item.ref} ${item.unit}`.trim() })
    }
  }
  if (report.bText) out.push({ itemName: 'B 超检查', resultValue: report.bText, refRange: '阴性' })
  if (report.ecgText) out.push({ itemName: '心电图检查', resultValue: report.ecgText, refRange: '阴性' })
  if (report.sbpR > 140 || report.dbpR > 90) {
    out.push({ itemName: '血压（右手）', resultValue: `${report.sbpR}/${report.dbpR} mmHg`, refRange: '90-140/60-90 mmHg' })
  }
  if (report.sbpL > 140 || report.dbpL > 90) {
    out.push({ itemName: '血压（左手）', resultValue: `${report.sbpL}/${report.dbpL} mmHg`, refRange: '90-140/60-90 mmHg' })
  }
  if (Math.abs(report.sbpR - report.sbpL) > 20 || Math.abs(report.dbpR - report.dbpL) > 10) {
    out.push({
      itemName: '血压差值',
      resultValue: `右手 ${report.sbpR}/${report.dbpR} mmHg，左手 ${report.sbpL}/${report.dbpL} mmHg`,
      refRange: '收缩压差＜20 / 舒张压差＜10 mmHg',
    })
  }
  if (report.bmi >= 28 || (report.bmi > 0 && report.bmi < 18.5)) {
    out.push({ itemName: 'BMI', resultValue: report.bmi.toFixed(1), refRange: '18.5-23.9' })
  }
  if (report.fbs > 6.1) out.push({ itemName: '空腹血糖', resultValue: `${report.fbs} mmol/L`, refRange: '3.9-6.1 mmol/L' })
  if (report.pbs && Number(report.pbs) > 11.1) {
    out.push({ itemName: '餐后血糖', resultValue: `${report.pbs} mmol/L`, refRange: '<11.1 mmol/L' })
  }
  const waistHigh = report.sex === '男' ? 90 : 85
  if (report.waistline > waistHigh) {
    out.push({ itemName: '腰围', resultValue: `${report.waistline} cm`, refRange: `男≤90 / 女≤85 cm` })
  }
  return out
}

// ---------------------------------------------------------------------------
// 检验结果（已关联 LIS 的体检记录：血常规 + 生化 + 尿常规）
// ---------------------------------------------------------------------------

export interface AssayItem {
  code: string
  name: string
  value: string
  unit: string
  ref: string
  hint?: 'H' | 'L'
}

export interface AssayEntry {
  category: 'HM' | 'CH' | 'UR'
  title: string
  items: AssayItem[]
  collector: string
  observedTime: string
  reviewDoctor: string
}

export function buildAssays(record: ExamRecord): AssayEntry[] {
  const variant = record.id % 3
  const observedTime = formatStamp(record.checkDate)

  const hm: AssayItem[] = [
    { code: '6690-2', name: '白细胞计数', value: '6.2', unit: '10^9/L', ref: '3.50-9.50' },
    { code: '789-8', name: '红细胞计数', value: '4.35', unit: '10^12/L', ref: '3.80-5.80' },
    { code: '718-7', name: '血红蛋白', value: '132', unit: 'g/L', ref: '115-175' },
    { code: '4544-3', name: '红细胞压积', value: '41.2', unit: '%', ref: '35.0-50.0' },
    { code: '787-2', name: '平均红细胞体积', value: '91.0', unit: 'fL', ref: '82.0-100.0' },
    { code: '785-6', name: '平均血红蛋白量', value: '30.1', unit: 'pg', ref: '27.0-34.0' },
    { code: '786-4', name: '平均血红蛋白浓度', value: '331', unit: 'g/L', ref: '316-354' },
    { code: '777-3', name: '血小板计数', value: '218', unit: '10^9/L', ref: '125-350' },
    { code: '770-8', name: '中性粒细胞百分比', value: '61.2', unit: '%', ref: '40.0-75.0' },
    { code: '736-9', name: '淋巴细胞百分比', value: '30.5', unit: '%', ref: '20.0-50.0' },
    { code: '5905-5', name: '单核细胞百分比', value: '5.8', unit: '%', ref: '3.0-10.0' },
    { code: '713-8', name: '嗜酸性粒细胞百分比', value: '2.0', unit: '%', ref: '0.4-8.0' },
    { code: '788-0', name: '红细胞分布宽度-CV', value: '12.8', unit: '%', ref: '11.0-16.0' },
    { code: '32623-1', name: '平均血小板体积', value: '9.4', unit: 'fL', ref: '7.0-11.0' },
  ]

  const ch: AssayItem[] = [
    { code: '2345-7', name: '葡萄糖', value: variant === 2 ? '7.3' : '5.4', unit: 'mmol/L', ref: '3.89-5.83', hint: variant === 2 ? 'H' : undefined },
    { code: '3094-0', name: '尿素氮', value: '5.6', unit: 'mmol/L', ref: '2.9-8.2' },
    { code: '2160-0', name: '肌酐', value: '78', unit: 'μmol/L', ref: '45-104' },
    { code: '1751-7', name: '白蛋白', value: '43.0', unit: 'g/L', ref: '37-56' },
    { code: '2885-2', name: '总蛋白', value: '71.0', unit: 'g/L', ref: '64-83' },
    { code: '1742-6', name: '丙氨酸氨基转移酶', value: '24', unit: 'U/L', ref: '0-40' },
    { code: '1920-8', name: '天冬氨酸氨基转移酶', value: '22', unit: 'U/L', ref: '0-40' },
    { code: '2093-3', name: '总胆固醇', value: '4.8', unit: 'mmol/L', ref: '0-5.2' },
    { code: '2571-8', name: '甘油三酯', value: variant === 1 ? '2.31' : '1.32', unit: 'mmol/L', ref: '0-1.71', hint: variant === 1 ? 'H' : undefined },
    { code: '2085-9', name: '高密度脂蛋白胆固醇', value: '1.35', unit: 'mmol/L', ref: '1.04-2.07' },
    { code: '13457-7', name: '低密度脂蛋白胆固醇', value: variant === 1 ? '3.52' : '2.45', unit: 'mmol/L', ref: '0-3.12', hint: variant === 1 ? 'H' : undefined },
    { code: '3084-1', name: '尿酸', value: '342', unit: 'μmol/L', ref: '155-428' },
  ]

  const ur: AssayItem[] = [
    { code: '2888-6', name: '尿蛋白', value: '-', unit: '', ref: '-' },
    { code: '2339-8', name: '尿糖', value: '-', unit: '', ref: '-' },
    { code: '5801-0', name: '隐血', value: '-', unit: '', ref: '-' },
    { code: '5799-4', name: '酮体', value: '-', unit: '', ref: '-' },
    { code: '5803-9', name: '尿比重', value: '1.018', unit: '', ref: '1.003-1.029' },
    { code: '5804-7', name: '酸碱度', value: '6.0', unit: '', ref: '4.5-8.0' },
    { code: '5796-8', name: '白细胞酯酶', value: '-', unit: '', ref: '-' },
    { code: '5796-0', name: '亚硝酸盐', value: '-', unit: '', ref: '-' },
  ]

  return [
    { category: 'HM', title: '血常规（体检）', items: hm, collector: '李技师', observedTime, reviewDoctor: '郑医生' },
    { category: 'CH', title: '生化检查（体检）', items: ch, collector: '李技师', observedTime, reviewDoctor: '郑医生' },
    { category: 'UR', title: '尿常规（体检）', items: ur, collector: '李技师', observedTime, reviewDoctor: '郑医生' },
  ]
}

// ---------------------------------------------------------------------------
// 体检总结：模拟 AI 汇总（不调模型，按异常清单组织一段可读的总结文本）
// ---------------------------------------------------------------------------

export const DEFAULT_SUMMARY_INSTRUCTION =
  '请根据本次体检的异常结果写一段体检总结，分「异常结果解读」和「复查与生活干预建议」两部分，语言通俗，结尾注明仅供参考。'

function explainAbnormal(item: AbnormalItem): string {
  const name = item.itemName
  if (name.includes('血压')) return '提示血压升高，需警惕高血压，建议非同日复测血压并记录家庭自测值。'
  if (name === 'BMI') return '提示体重异常（超重 / 肥胖或偏瘦），与高血压、糖尿病等慢性病风险相关，需要体重管理。'
  if (name.includes('血糖') || name === '葡萄糖') return '提示血糖升高，需复查空腹血糖及糖化血红蛋白，必要时到内分泌科就诊。'
  if (name === '腰围') return '提示中心型肥胖，是心脑血管及代谢性疾病的重要危险因素。'
  if (name.includes('B 超')) return '为影像学阳性所见，建议结合症状定期复查，必要时到上级医院进一步检查。'
  if (name.includes('心电图')) return '为心电图异常所见，建议结合血压、症状于心内科随诊复查心电图。'
  if (name.includes('甘油三酯') || name.includes('低密度脂蛋白')) return '提示血脂偏高，建议低脂饮食、规律运动，3 个月后复查血脂。'
  return '结果超出参考范围，建议复查并结合临床症状进一步评估。'
}

function adviceFor(item: AbnormalItem): string {
  const name = item.itemName
  if (name.includes('血压')) return '低盐饮食（每日食盐＜5 g），规律监测血压，如复测仍高请到全科门诊就诊。'
  if (name === 'BMI' || name === '腰围') return '控制总热量摄入，每周进行不少于 150 分钟的中等强度运动，逐步减轻体重。'
  if (name.includes('血糖') || name === '葡萄糖') return '控制主食与含糖食物摄入，复查空腹血糖及糖化血红蛋白。'
  if (name.includes('B 超')) return '3-6 个月复查腹部超声，如出现不适及时就诊。'
  if (name.includes('心电图')) return '注意休息、避免劳累，1-2 周后复查心电图。'
  if (name.includes('甘油三酯') || name.includes('低密度脂蛋白')) return '减少动物内脏与油炸食品摄入，规律运动，3 个月后复查血脂。'
  return '按医师建议复查相关指标。'
}

export interface SummaryReplyInput {
  resident: Resident
  report: ExamReportData
  abnormal: AbnormalItem[]
  /** 医生补充要求（与默认指令不同才算） */
  extra: string
  /** 当前已有的总结草稿（非空且带补充要求时，按修订处理） */
  draft: string
}

export function buildMockSummaryReply(input: SummaryReplyInput): string {
  const { resident, report, abnormal, extra, draft } = input
  if (draft && extra) {
    return `${draft}\n\n补充说明：${extra}。\n本总结由 AI 辅助生成，仅供临床参考，请主管医师审阅签署。`
  }
  const lines: string[] = []
  lines.push(`${resident.name}，${resident.sex}，${ageOf(resident)} 岁。`)
  if (abnormal.length === 0) {
    lines.push('本次年度健康体检各项检查未见明显异常。')
    lines.push('')
    lines.push('一、总体评价')
    lines.push(
      `血压 ${report.sbpR}/${report.dbpR} mmHg、空腹血糖 ${report.fbs} mmol/L、BMI ${report.bmi.toFixed(1)}，均在参考范围内；心肺听诊未见异常，腹部超声及心电图未见明显异常。`,
    )
    lines.push('')
    lines.push('二、健康建议')
    lines.push('1. 保持低盐低脂饮食，规律作息，适量运动（每周不少于 150 分钟中等强度活动）。')
    lines.push('2. 继续做好高血压、糖尿病等慢性病筛查，建议每年参加一次健康体检。')
    if (extra) lines.push('', `（已按补充要求调整：${extra}）`)
    lines.push('', '本总结由 AI 辅助生成，仅供临床参考，请主管医师审阅签署。')
    return lines.join('\n')
  }
  lines.push('本次年度健康体检发现以下异常结果：')
  abnormal.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.itemName}：${item.resultValue}（参考范围：${item.refRange}）`)
  })
  lines.push('')
  lines.push('一、异常结果解读')
  abnormal.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.itemName}：${explainAbnormal(item)}`)
  })
  lines.push('')
  lines.push('二、复查与生活干预建议')
  // 同一类异常（左右手血压、甘油三酯 + 低密度脂蛋白、BMI + 腰围）给出的是同一条建议，去重后再编号
  const adviceLines: string[] = []
  const seenAdvice = new Set<string>()
  for (const item of abnormal) {
    const advice = adviceFor(item)
    if (seenAdvice.has(advice)) continue
    seenAdvice.add(advice)
    adviceLines.push(advice)
  }
  adviceLines.forEach((advice, i) => {
    lines.push(`${i + 1}. ${advice}`)
  })
  if (extra) lines.push('', `（已按补充要求调整：${extra}）`)
  lines.push('', '本总结由 AI 辅助生成，仅供临床参考，请主管医师审阅签署。')
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 统计报表快照（各县应体检 65 岁及以上老人数 + 近五年已体检人数序列）
// ---------------------------------------------------------------------------

export interface VillageStat {
  code: string
  label: string
  /** 应体检老人数（分母） */
  pop: number
  /** 2022–2026 各年已体检人数（分子） */
  series: Record<number, number>
}

export const STAT_YEARS = [DEMO_YEAR, DEMO_YEAR - 1, DEMO_YEAR - 2]

export const STAT_VILLAGES: VillageStat[] = [
  { code: 'G01', label: '东和村', pop: 420, series: { 2022: 280, 2023: 300, 2024: 318, 2025: 345, 2026: 386 } },
  { code: 'G02', label: '西塘村', pop: 380, series: { 2022: 330, 2023: 338, 2024: 340, 2025: 349, 2026: 351 } },
  { code: 'G03', label: '南溪村', pop: 350, series: { 2022: 362, 2023: 348, 2024: 330, 2025: 318, 2026: 298 } },
  { code: 'G04', label: '北岭村', pop: 310, series: { 2022: 270, 2023: 278, 2024: 284, 2025: 283, 2026: 286 } },
  { code: 'G05', label: '新丰村', pop: 290, series: { 2022: 236, 2023: 228, 2024: 226, 2025: 229, 2026: 231 } },
  { code: 'G06', label: '石桥村', pop: 260, series: { 2022: 196, 2023: 208, 2024: 218, 2025: 226, 2026: 240 } },
  { code: 'G07', label: '柳岸村', pop: 240, series: { 2022: 250, 2023: 232, 2024: 214, 2025: 198, 2026: 180 } },
  { code: 'G08', label: '清河村', pop: 210, series: { 2022: 160, 2023: 168, 2024: 176, 2025: 184, 2026: 196 } },
]

export interface VillageRate {
  code: string
  label: string
  pop: number
  exam: number
  /** 完成率（%） */
  pct: number
}

export function ratesOf(year: number): VillageRate[] {
  return STAT_VILLAGES.map((v) => {
    const exam = v.series[year] ?? 0
    return { code: v.code, label: v.label, pop: v.pop, exam, pct: v.pop > 0 ? (exam / v.pop) * 100 : 0 }
  })
}

export type TrendKind = 'up' | 'down' | 'flat'

/** 体检活跃度：与上一年相比变化 ≥ ±3% 记为上升 / 下降，其余为平稳 */
export function trendOf(v: VillageStat, year: number): TrendKind {
  const cur = v.series[year] ?? 0
  const prev = v.series[year - 1] ?? 0
  if (prev <= 0) return 'flat'
  const ratio = (cur - prev) / prev
  if (ratio >= 0.03) return 'up'
  if (ratio <= -0.03) return 'down'
  return 'flat'
}

/** AI 汇总默认要求（每次重置会话 / 切换年度时回填到输入框） */
export function defaultAnnualRequirements(year: number): string {
  return (
    `请以基层卫生管理者视角撰写《${year} 年度老年人健康体检工作分析》：` +
    '包含总体完成情况、各村对比与差距分析、亮点与不足、下一步工作建议四部分；' +
    '语言正式简练，全文 600-800 字，并在合适位置插入图表。'
  )
}

export interface AnnualReportInput {
  year: number
  rates: VillageRate[]
  /** 体检活跃上升的村名 */
  rising: string[]
  /** 体检活跃下降的村名 */
  declining: string[]
  /** 医生本次输入的提示词 */
  prompt: string
}

/** 模拟 AI 年度报告：按统计快照组织四段式正文，并插入 [[CHART:...]] 图表占位 */
export function buildMockAnnualReport(input: AnnualReportInput): string {
  const { year, rates, rising, declining, prompt } = input
  const totalPop = rates.reduce((s, r) => s + r.pop, 0)
  const totalExam = rates.reduce((s, r) => s + r.exam, 0)
  const pct = totalPop > 0 ? (totalExam / totalPop) * 100 : 0
  const byPct = [...rates].sort((a, b) => b.pct - a.pct)
  const best = byPct[0]
  const worst = byPct[byPct.length - 1]
  const above = byPct.filter((r) => r.pct >= pct).length
  const below = byPct.length - above

  const lines: string[] = [
    '一、总体完成情况',
    `${year} 年，全街道 ${rates.length} 个村（居）65 岁及以上老年人应体检 ${totalPop} 人，实际完成体检 ${totalExam} 人，总体完成率 ${pct.toFixed(1)}%。`,
    '[[CHART:elderly_pie]]',
    '从各村应体检老人分布看，人口基数较大的村（居）承担了主要体检任务量，各村任务量与完成量并不均衡，见图 1。',
  ]
  if (best && worst) {
    lines.push('', '二、各村对比与差距分析')
    lines.push(
      `从完成率看，${best.label}最高（${best.pct.toFixed(1)}%），${worst.label}最低（${worst.pct.toFixed(1)}%），两者相差 ${(best.pct - worst.pct).toFixed(1)} 个百分点。`,
    )
    lines.push('[[CHART:exam_pie]]')
    lines.push('已完成体检人数在 8 个村（居）之间的分布见图 2。')
    lines.push('[[CHART:gap]]')
    lines.push('图 3 中体检缺口为负且绝对值较大的村，需要优先安排补检；为正值说明已超额完成年度任务。')
    lines.push('[[CHART:share]]')
    lines.push('图 4 按占全街道的份额比较：应体检份额明显高于已体检份额的村，是下一阶段最需要补量的对象。')
  }
  lines.push('', '三、亮点与不足')
  lines.push(
    `近一年体检活跃度上升的村（居）：${rising.length ? rising.join('、') : '暂无'}；活跃度下降的村（居）：${declining.length ? declining.join('、') : '暂无'}。`,
  )
  lines.push(`完成率高于或等于全街道平均（${pct.toFixed(1)}%）的村有 ${above} 个，低于平均的有 ${below} 个，后者应作为下一阶段督导的重点。`)
  lines.push('', '四、下一步工作建议')
  lines.push('1. 对完成率低于全街道平均的村开展专项督导，逐人核对未检名单，利用「通知 → 关联报告 → 打印报告」闭环尽快完成补检。')
  lines.push('2. 对连续两年体检活跃度下降的村增加下乡体检场次，提前做好宣传动员与交通安排。')
  lines.push('3. 做实体检结果反馈与健康指导，把体检总结与健康教育处方一并送到老年人手中，提高体检获得感。')
  if (prompt && prompt !== defaultAnnualRequirements(year)) {
    lines.push('', `（已结合补充要求调整：${prompt}）`)
  }
  lines.push('', '本报告由 AI 辅助生成，数据来源于 HIS 统计快照，仅供内部工作参考。')
  return lines.join('\n')
}