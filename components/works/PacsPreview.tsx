'use client'

// PACS 客户端演示（详情浮层「在线演示」tab）：把 hip-client 的影像工作台模块移植为可交互 Web demo。
// 逐屏镜像真实客户端（src/app/imaging、src/app/viewer）：
//   Worklist（HIS 待检查列表 → 发送 Worklist）/ 排期管理 / 报告列表（待书写队列）/
//   影像诊断（检查信息 + 关联影像 + 影像表现 / 诊断意见 + 个人·公共模板 + 状态流转 + 打印报告）/
//   审核列表（待审核 / 已审核）/ 打印模板（模板设计器）/
//   DICOM 阅片器（黑色画布 + 工具栏 + 序列缩略图 + AI 辅助：选片 → 所见/病灶/相似病例）。
// 纯前端 mock：不连院内服务、不读 DICOM 文件；影像为 SVG 示意片，患者与数据均为编造的泛化样例。
// 真实端状态机与服务端一致：draft → submitted → reviewed，全部操作只写本页 state。

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import {
  IconAngle,
  IconArrowBackUp,
  IconArrowLeft,
  IconArrowsMove,
  IconCalendarClock,
  IconCheck,
  IconCircleCheck,
  IconCircleX,
  IconClipboardCheck,
  IconContrast,
  IconDeviceFloppy,
  IconDownload,
  IconEye,
  IconFileDownload,
  IconFileText,
  IconFlipHorizontal,
  IconIdBadge2,
  IconLoader2,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconPrinter,
  IconRadio,
  IconRefresh,
  IconRotateClockwise,
  IconRulerMeasure,
  IconScanEye,
  IconSearch,
  IconSettings,
  IconSparkles,
  IconSquareDashed,
  IconTrash,
  IconTypography,
  IconX,
  IconZoomIn,
} from '@tabler/icons-react'
import {
  HipChip,
  HipEmptyRow,
  HipHead,
  HipModal,
  HipPager,
  HipShell,
  MockXray,
  useHipToast,
  xrayKindOf,
  type HipNavGroup,
  type XrayKind,
} from './hip-ui'

// ---------- 类型与 mock 数据（全部编造，不含真实患者与院内信息） ----------

type ReportStatus = 'draft' | 'submitted' | 'reviewed'

interface PacsReport {
  id: number
  date: string
  patient: string
  sex: '男' | '女'
  age: number
  bodyPart: string
  files: number
  complaint: string
  diagnosis: string
  /** 缺省 = 待诊断（影像已到、报告未建） */
  status?: ReportStatus
  findings: string
  impression: string
  positive: boolean
  author: string
  reviewer: string
}

const STATUS_LABEL: Record<ReportStatus, string> = { draft: '草稿', submitted: '待审核', reviewed: '已审核' }

const CLINIC = '示例社区卫生服务中心'
const CURRENT_USER = { name: '王医生', role: '影像科 · 执业医师' }

const INITIAL_REPORTS: PacsReport[] = [
  {
    id: 1, date: '2026-12-19', patient: '陈秀兰', sex: '女', age: 62, bodyPart: '胸部', files: 1,
    complaint: '咳嗽、咳痰 3 天', diagnosis: '支气管炎？', status: 'draft',
    findings: '胸廓对称，两肺纹理增多、增粗、边缘模糊，未见明确斑片状实质性浸润影；心影大小形态未见异常，双侧膈面光滑，肋膈角锐利。',
    impression: '两肺纹理增多，考虑支气管炎，请结合临床。', positive: false, author: '王医生', reviewer: '',
  },
  {
    id: 2, date: '2026-12-19', patient: '林建国', sex: '男', age: 57, bodyPart: '胸部', files: 2,
    complaint: '发热伴咳嗽 2 天', diagnosis: '社区获得性肺炎？',
    findings: '', impression: '', positive: false, author: '', reviewer: '',
  },
  {
    id: 3, date: '2026-12-19', patient: '王丽华', sex: '女', age: 45, bodyPart: '腰椎', files: 2,
    complaint: '腰痛 1 周，久坐后加重', diagnosis: '腰痛待查',
    findings: '', impression: '', positive: false, author: '', reviewer: '',
  },
  {
    id: 4, date: '2026-12-18', patient: '张伟明', sex: '男', age: 68, bodyPart: '胸部', files: 1,
    complaint: '胸闷 2 周', diagnosis: '冠心病？',
    findings: '', impression: '', positive: false, author: '', reviewer: '',
  },
  {
    id: 5, date: '2026-12-18', patient: '黄淑珍', sex: '女', age: 54, bodyPart: '右膝关节', files: 2,
    complaint: '右膝疼痛 2 月，上下楼加重', diagnosis: '右膝骨关节炎？',
    findings: '', impression: '', positive: false, author: '', reviewer: '',
  },
  {
    id: 6, date: '2026-12-17', patient: '刘志强', sex: '男', age: 39, bodyPart: '腹部', files: 1,
    complaint: '上腹痛 1 天', diagnosis: '急性胃炎？',
    findings: '', impression: '', positive: false, author: '', reviewer: '',
  },
  {
    id: 7, date: '2026-12-19', patient: '郑小梅', sex: '女', age: 31, bodyPart: '胸部', files: 1,
    complaint: '健康体检', diagnosis: '—', status: 'submitted',
    findings: '胸廓对称，两肺纹理清晰，未见明确实质性病变影；双侧肺门不大，纵隔居中，心影大小形态正常；双侧膈面光滑，肋膈角锐利。',
    impression: '胸部正位片未见明确异常。', positive: false, author: '王医生', reviewer: '',
  },
  {
    id: 8, date: '2026-12-18', patient: '吴国平', sex: '男', age: 71, bodyPart: '胸部', files: 1,
    complaint: '咳嗽 1 月，晨起明显', diagnosis: '慢性支气管炎', status: 'reviewed',
    findings: '两肺纹理增多、紊乱，以中下肺野为著，未见明确实质性浸润影；主动脉结见弧形钙化影；心影大小形态未见异常；双侧肋膈角锐利。',
    impression: '慢性支气管炎表现；主动脉结钙化。', positive: true, author: '王医生', reviewer: '赵主任',
  },
  {
    id: 9, date: '2026-12-18', patient: '周敏', sex: '女', age: 48, bodyPart: '腰椎', files: 2,
    complaint: '腰痛伴左下肢麻木 2 周', diagnosis: '腰椎间盘突出？', status: 'submitted',
    findings: '腰椎生理曲度变直，L4/5 椎间隙稍变窄，椎体边缘见轻度骨质增生，未见明确骨折征象；椎旁软组织未见明显异常。',
    impression: '腰椎退行性变，L4/5 椎间隙稍窄，建议必要时行 MRI 进一步检查。', positive: true, author: '王医生', reviewer: '',
  },
  {
    id: 10, date: '2026-12-17', patient: '蔡文杰', sex: '男', age: 26, bodyPart: '左踝', files: 2,
    complaint: '左踝扭伤 1 天', diagnosis: '左踝骨折？', status: 'reviewed',
    findings: '左踝关节骨质结构完整，关节间隙正常，骨皮质连续，未见明确骨折线影；周围软组织轻度肿胀。',
    impression: '左踝关节未见明确骨折，周围软组织轻度肿胀。', positive: false, author: '王医生', reviewer: '赵主任',
  },
]

interface WorklistOrder {
  yjxh: string
  name: string
  sex: '男' | '女'
  age: string
  item: string
  diag: string
  complaint: string
  dept: string
  time: string
}

const MOCK_ORDERS: WorklistOrder[] = [
  { yjxh: 'YJ2026121901', name: '陈秀兰', sex: '女', age: '62岁', item: '胸部正位（DR）', diag: '支气管炎？', complaint: '咳嗽、咳痰 3 天', dept: '内科门诊', time: '2026-12-19 08:12' },
  { yjxh: 'YJ2026121902', name: '林建国', sex: '男', age: '57岁', item: '胸部正侧位（DR）', diag: '社区获得性肺炎？', complaint: '发热伴咳嗽 2 天', dept: '内科门诊', time: '2026-12-19 08:26' },
  { yjxh: 'YJ2026121903', name: '王丽华', sex: '女', age: '45岁', item: '腰椎正侧位（DR）', diag: '腰痛待查', complaint: '腰痛 1 周，久坐后加重', dept: '中医科', time: '2026-12-19 08:41' },
  { yjxh: 'YJ2026121904', name: '张伟明', sex: '男', age: '68岁', item: '胸部正位（DR）', diag: '冠心病？', complaint: '胸闷 2 周', dept: '内科门诊', time: '2026-12-19 08:55' },
  { yjxh: 'YJ2026121905', name: '黄淑珍', sex: '女', age: '54岁', item: '右膝关节正侧位（DR）', diag: '右膝骨关节炎？', complaint: '右膝疼痛 2 月，上下楼加重', dept: '骨科门诊', time: '2026-12-19 09:03' },
  { yjxh: 'YJ2026121906', name: '刘志强', sex: '男', age: '39岁', item: '腹部立位（DR）', diag: '急性胃炎？', complaint: '上腹痛 1 天', dept: '急诊科', time: '2026-12-19 09:17' },
  { yjxh: 'YJ2026121907', name: '周敏', sex: '女', age: '48岁', item: '腰椎正侧位（DR）', diag: '腰椎间盘突出？', complaint: '腰痛伴左下肢麻木 2 周', dept: '骨科门诊', time: '2026-12-19 09:24' },
  { yjxh: 'YJ2026121908', name: '蔡文杰', sex: '男', age: '26岁', item: '左踝关节正侧位（DR）', diag: '左踝骨折？', complaint: '左踝扭伤 1 天', dept: '急诊科', time: '2026-12-19 09:38' },
]

type MwlStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELED'

interface ScheduleRow {
  id: number
  time: string
  patient: string
  patientId: string
  sex: '男' | '女'
  procedure: string
  modality: string
  station: string
  status: MwlStatus
}

const MWL_STATUS_LABEL: Record<MwlStatus, string> = { SCHEDULED: '待拍摄', COMPLETED: '已拍摄', CANCELED: '已取消' }

const INITIAL_SCHEDULE: ScheduleRow[] = [
  { id: 1, time: '08:30', patient: '陈秀兰', patientId: 'P20261219001', sex: '女', procedure: '胸部正位（DR）', modality: 'DR', station: 'DR-ROOM1', status: 'COMPLETED' },
  { id: 2, time: '08:50', patient: '林建国', patientId: 'P20261219002', sex: '男', procedure: '胸部正侧位（DR）', modality: 'DR', station: 'DR-ROOM1', status: 'SCHEDULED' },
  { id: 3, time: '09:10', patient: '王丽华', patientId: 'P20261219003', sex: '女', procedure: '腰椎正侧位（DR）', modality: 'DR', station: 'DR-ROOM1', status: 'SCHEDULED' },
  { id: 4, time: '09:30', patient: '张伟明', patientId: 'P20261219004', sex: '男', procedure: '胸部正位（DR）', modality: 'DR', station: '', status: 'SCHEDULED' },
  { id: 5, time: '10:00', patient: '黄淑珍', patientId: 'P20261219005', sex: '女', procedure: '右膝关节正侧位（DR）', modality: 'DR', station: 'DR-ROOM1', status: 'CANCELED' },
  { id: 6, time: '10:20', patient: '刘志强', patientId: 'P20261219006', sex: '男', procedure: '腹部立位（DR）', modality: 'DR', station: 'DR-ROOM1', status: 'SCHEDULED' },
]

interface ImagingTemplate {
  id: string
  name: string
  findings: string
  impression: string
  author?: string
}

const INITIAL_PERSONAL_TEMPLATES: ImagingTemplate[] = [
  {
    id: 'p-1', name: '胸部正位·体检常规',
    findings: '胸廓对称，两肺纹理清晰，未见明确实质性病变影；双侧肺门不大，纵隔居中，心影大小形态正常；双侧膈面光滑，肋膈角锐利。',
    impression: '胸部正位片未见明确异常。',
  },
  {
    id: 'p-2', name: '胸部正位·复查对比',
    findings: '与既往片比较，两肺纹理稍增多，未见明确新发实质性病变影；心影及纵隔形态未见异常；双侧肋膈角锐利。',
    impression: '胸部正位片较前相仿，请结合临床。',
  },
]

const INITIAL_PUBLIC_TEMPLATES: ImagingTemplate[] = [
  {
    id: 'pub-1', name: '胸部正位·正常', author: '默认模板',
    findings: '胸廓对称，两肺纹理清晰，未见明确实质性病变影；双侧肺门不大，纵隔居中，心影大小形态未见异常；双侧膈面光滑，肋膈角锐利。',
    impression: '胸部正位片未见明确异常。',
  },
  {
    id: 'pub-2', name: '胸部正位·支气管炎', author: '默认模板',
    findings: '胸廓对称，两肺纹理增多、增粗、边缘模糊，未见明确斑片状实质性浸润影；心影及纵隔形态未见异常；双侧膈面光滑，肋膈角锐利。',
    impression: '两肺纹理增多，考虑支气管炎，请结合临床。',
  },
  {
    id: 'pub-3', name: '胸部正位·肺炎', author: '王医生',
    findings: '胸廓对称，右下肺野可见斑片状密度增高影，边界模糊；余肺野纹理清晰，未见明确实质性病变；心影大小形态未见异常，双侧肋膈角锐利。',
    impression: '右下肺斑片影，考虑感染性病变，请结合临床。',
  },
  {
    id: 'pub-4', name: '腰椎正侧位·退行性变', author: '王医生',
    findings: '腰椎生理曲度存在，序列整齐，各椎体边缘可见不同程度唇样骨质增生，椎间隙未见明显变窄，附件未见明确骨质破坏征象。',
    impression: '腰椎退行性变。',
  },
  {
    id: 'pub-5', name: '膝关节正侧位·退行性变', author: '默认模板',
    findings: '右膝关节骨质结构完整，关节间隙略变窄，关节边缘可见骨质增生，未见明确骨折征象，周围软组织未见明显异常肿胀。',
    impression: '右膝关节退行性变。',
  },
  {
    id: 'pub-6', name: '腹部立位·未见异常', author: '默认模板',
    findings: '腹部立位片示双侧膈下未见游离气体影，腹部肠管未见明显扩张及气液平面，未见明确阳性结石影。',
    impression: '腹部立位片未见明确异常。',
  },
]

// ---------- 打印模板：item 级模板引擎（镜像 hip-client src/app/imaging/print） ----------
// 模板 = 一组 A4 绝对定位元素（文字 / 信息行 / 图片 / 分隔线），坐标相对「页边距内缘」：
// x 为内容区宽的百分比，y 为距上边距的 mm。文字可内嵌 {{key}} 变量占位；
// 变量只定义 key 与中文名，不带示例文字——设计器画布与预览里变量处显示 key 本身，
// 只有打印时才由 buildReportVariables 把报告真实数据填进去。

const DEMO_TODAY = '2026-12-19'

interface ReportVariableField {
  key: string
  label: string
}

type ReportVariables = Record<string, string>

const REPORT_VARIABLES: ReportVariableField[] = [
  { key: 'patient_name', label: '患者姓名' },
  { key: 'exam_date', label: '检查日期' },
  { key: 'body_part', label: '检查部位' },
  { key: 'complaint', label: '主诉' },
  { key: 'diagnosis', label: '初步诊断' },
  { key: 'findings', label: '影像表现' },
  { key: 'impression', label: '诊断意见(印象)' },
  { key: 'remark', label: '备注' },
  { key: 'positive_flag', label: '诊断结果' },
  { key: 'report_status', label: '报告状态' },
  { key: 'reporter_name', label: '报告医师' },
  { key: 'reviewer_name', label: '审核医师' },
  { key: 'print_date', label: '打印日期' },
]

function variableLabel(key: string): string {
  return REPORT_VARIABLES.find((f) => f.key === key)?.label ?? ''
}

/** 设计器画布 / 预览用的变量：每个 key 显示它自己（不含任何示例文字） */
function keyDisplayVariables(): ReportVariables {
  return Object.fromEntries(REPORT_VARIABLES.map((f) => [f.key, f.key]))
}

const PRINT_STATUS_TEXT: Record<ReportStatus, string> = { draft: '草稿', submitted: '待审核', reviewed: '已审核' }

interface ReportPrintInput {
  patient: string
  date: string
  bodyPart: string
  complaint: string
  diagnosis: string
  findings: string
  impression: string
  positive: boolean
  status: ReportStatus
  author: string
  reviewer: string
}

/** 组装打印变量（仅打印时调用）：来自报告编辑页当前数据，print_date 即打印时刻 */
function buildReportVariables(input: ReportPrintInput): ReportVariables {
  return {
    patient_name: input.patient,
    exam_date: input.date,
    body_part: input.bodyPart.trim(),
    complaint: input.complaint.trim(),
    diagnosis: input.diagnosis.trim(),
    findings: input.findings.trim(),
    impression: input.impression.trim(),
    remark: '',
    positive_flag: input.positive ? '阳性' : '阴性',
    report_status: PRINT_STATUS_TEXT[input.status],
    reporter_name: input.author.trim(),
    reviewer_name: input.reviewer.trim(),
    print_date: DEMO_TODAY,
  }
}

type TextAlign = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'

interface TextItem {
  kind: 'text'
  id: string
  /** 组件名（画布重叠 / 属性面板显示） */
  name: string
  x: number
  y: number
  w: number
  /** 最小高度 mm：内容超出时向下延伸 */
  h: number
  valign: VAlign
  /** 内边距 mm */
  padTop: number
  padRight: number
  padBottom: number
  padLeft: number
  /** 内容二选一：text 纯文本 / variable 映射单个变量（此时 text 即 {{key}}） */
  mode: 'text' | 'variable'
  text: string
  fontSize: number
  bold: boolean
  align: TextAlign
}

/** 信息行（网格）列：字面量标题 + 绑定变量 + 跨列数 */
interface GridCell {
  title: string
  key: string
  span: number
}

interface GridItem {
  kind: 'grid'
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
  fontSize: number
  columns: GridCell[]
}

interface LogoItem {
  kind: 'logo'
  id: string
  name: string
  x: number
  y: number
  /** 宽度 mm */
  w: number
  /** 高度 mm；0 = 按原图比例随宽度缩放 */
  h: number
  /** data:image 源（缺省时画布显示占位框） */
  src: string
}

interface RuleItem {
  kind: 'rule'
  id: string
  name: string
  x: number
  y: number
  w: number
}

type PrintItem = TextItem | GridItem | LogoItem | RuleItem
type ItemKind = PrintItem['kind']

const ITEM_KIND_LABELS: Record<ItemKind, string> = { text: '文字', grid: '信息行', logo: '图片', rule: '分隔线' }

interface PagePadding {
  top: number
  right: number
  bottom: number
  left: number
}

interface PrintTemplate {
  id: string
  name: string
  items: PrintItem[]
  padding: PagePadding
  updated: string
}

let printItemSeed = 0
function newItemId(): string {
  printItemSeed += 1
  return `pt-i${printItemSeed}`
}

const PAGE_W_MM = 210
const PAGE_H_MM = 297
/** A4 纸面像素尺寸（@96dpi，用于画布/预览自动缩放） */
const A4_PX_W = (PAGE_W_MM * 96) / 25.4
const A4_PX_H = (PAGE_H_MM * 96) / 25.4

/** 内容恰为单个 {{key}}（变量映射模式的内容形态） */
const SINGLE_VARIABLE = /^\{\{\s*([a-z_]+)\s*\}\}$/

const PLACEHOLDER_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/g

/** {{key}} 插值：命中的变量替换为其值（画布/预览的值为 key 本身，打印时为报告真实数据） */
function interpolate(text: string, variables: ReportVariables): string {
  return text.replace(PLACEHOLDER_PATTERN, (raw, key: string) => (key in variables ? variables[key] : raw))
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000

/** x（内容区宽 %）→ 相对整纸的 left：pad.left + x% × 内容区宽 */
function contentLeft(pad: PagePadding, x: number): string {
  return `calc(${pad.left}mm + (100% - ${pad.left + pad.right}mm) * ${round3(x / 100)})`
}

/** w（内容区宽 %）→ 相对整纸的 width */
function contentWidth(pad: PagePadding, w: number): string {
  return `calc((100% - ${pad.left + pad.right}mm) * ${round3(w / 100)})`
}

/** 示例机构 Logo：内联 SVG data URL（占位图形，不含任何真实机构标识） */
const MOCK_CLINIC_LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="58" fill="#ffffff" stroke="#1d4ed8" stroke-width="6"/><circle cx="64" cy="64" r="46" fill="#2563eb"/><path d="M102 64a38 38 0 1 1-38-38" fill="none" stroke="#93c5fd" stroke-width="7" stroke-linecap="round"/><rect x="55" y="36" width="18" height="56" rx="4" fill="#ffffff"/><rect x="36" y="55" width="56" height="18" rx="4" fill="#ffffff"/></svg>',
  )

function txt(name: string, text: string, o: Partial<TextItem> = {}): TextItem {
  return {
    kind: 'text', id: newItemId(), name, x: 0, y: 0, w: 100, h: 8, valign: 'top',
    padTop: 0, padRight: 0, padBottom: 0, padLeft: 0, mode: 'text', text, fontSize: 11, bold: false, align: 'left', ...o,
  }
}

function varTxt(name: string, key: string, o: Partial<TextItem> = {}): TextItem {
  return txt(name, `{{${key}}}`, { mode: 'variable', ...o })
}

function grid(name: string, y: number, cols: [string, string, number?][], o: Partial<GridItem> = {}): GridItem {
  return {
    kind: 'grid', id: newItemId(), name, x: 0, y, w: 100, h: 8, fontSize: 11, ...o,
    columns: cols.map(([title, key, span]) => ({ title, key, span: span ?? 1 })),
  }
}

function rule(name: string, y: number, o: Partial<RuleItem> = {}): RuleItem {
  return { kind: 'rule', id: newItemId(), name, x: 0, y, w: 100, ...o }
}

/** 信息行列默认值：标题自动带变量中文名（信息行永不缺 label） */
function defaultCell(): GridCell {
  return { title: variableLabel('patient_name'), key: 'patient_name', span: 1 }
}

const DEFAULT_PADDING: PagePadding = { top: 14, right: 14, bottom: 14, left: 14 }
const FOOTNOTE_TEXT = '（本报告仅供临床参考，请结合临床及病史综合判断。）'

/** 默认模板：机构名称 + 报告标题 + 信息行 + 影像所见 / 印象变量 + 签名行 / 脚注贴底（撑满 A4，内容区净高 269mm） */
function defaultReportItems(): PrintItem[] {
  return [
    { kind: 'logo', id: newItemId(), name: '机构 Logo', x: 0, y: 0, w: 18, h: 0, src: MOCK_CLINIC_LOGO },
    txt('机构名称', CLINIC, { y: 1, h: 8, fontSize: 16, bold: true, align: 'center' }),
    txt('报告标题', '影像报告结果', { y: 10, h: 10, fontSize: 19, bold: true, align: 'center' }),
    rule('页眉分隔线', 22),
    grid('信息行 1', 25, [['姓名', 'patient_name'], ['检查日期', 'exam_date'], ['诊断结果', 'positive_flag']]),
    grid('信息行 2', 33, [['检查部位', 'body_part'], ['主诉', 'complaint']]),
    txt('影像所见标题', '影像所见：', { y: 43, h: 7, fontSize: 13, bold: true }),
    varTxt('影像表现', 'findings', { y: 51, h: 86, fontSize: 14 }),
    txt('印象标题', '印象：', { y: 142, h: 7, fontSize: 13, bold: true }),
    varTxt('诊断意见', 'impression', { y: 150, h: 82, fontSize: 14 }),
    rule('签名分隔线', 240),
    grid('签名行', 244, [['报告医师', 'reporter_name'], ['审核医师', 'reviewer_name'], ['报告日期', 'print_date']]),
    txt('脚注', FOOTNOTE_TEXT, { y: 262, h: 6, fontSize: 9, align: 'center' }),
  ]
}

/** 简版模板：胸片常规报告，信息行 + 两个变量文字 + 签名行 / 脚注贴底（撑满 A4，内容区净高 269mm） */
function chestReportItems(): PrintItem[] {
  return [
    txt('机构名称', CLINIC, { y: 0, h: 8, fontSize: 15, bold: true, align: 'center' }),
    txt('报告标题', '胸部 DR 检查报告单', { y: 9, h: 9, fontSize: 17, bold: true, align: 'center' }),
    rule('页眉分隔线', 21),
    grid('患者信息', 24, [['姓名', 'patient_name'], ['检查日期', 'exam_date'], ['检查部位', 'body_part']]),
    txt('影像表现标题', '影像表现：', { y: 36, h: 7, fontSize: 13, bold: true }),
    varTxt('影像表现', 'findings', { y: 44, h: 92, fontSize: 14 }),
    txt('诊断意见标题', '诊断意见：', { y: 143, h: 7, fontSize: 13, bold: true }),
    varTxt('诊断意见', 'impression', { y: 151, h: 86, fontSize: 14 }),
    rule('签名分隔线', 243),
    grid('签名行', 247, [['报告医师', 'reporter_name'], ['审核医师', 'reviewer_name'], ['打印日期', 'print_date']]),
    txt('脚注', FOOTNOTE_TEXT, { y: 262, h: 6, fontSize: 9, align: 'center' }),
  ]
}

const INITIAL_PRINT_TEMPLATES: PrintTemplate[] = [
  { id: 'pt-1', name: '影像诊断报告单（默认）', items: defaultReportItems(), padding: { ...DEFAULT_PADDING }, updated: '2026-12-02 10:18' },
  { id: 'pt-2', name: '胸部正位报告单（简版）', items: chestReportItems(), padding: { ...DEFAULT_PADDING }, updated: '2026-11-26 15:40' },
]

function cloneTemplate(t: PrintTemplate): PrintTemplate {
  return {
    ...t,
    padding: { ...t.padding },
    items: t.items.map((it) => (it.kind === 'grid' ? { ...it, columns: it.columns.map((c) => ({ ...c })) } : { ...it })),
  }
}

// ---------- 主入口 ----------

type PacsView = 'reports' | 'review' | 'worklist' | 'schedule' | 'templates'

const NAV_GROUPS: HipNavGroup[] = [
  {
    label: '影像工作台',
    items: [
      { key: 'worklist', label: 'Worklist', icon: <IconRadio size={15} /> },
      { key: 'schedule', label: '排期管理', icon: <IconCalendarClock size={15} /> },
      { key: 'reports', label: '报告列表', icon: <IconPhoto size={15} /> },
      { key: 'review', label: '审核列表', icon: <IconClipboardCheck size={15} /> },
      { key: 'templates', label: '打印模板', icon: <IconPrinter size={15} /> },
    ],
  },
]

export default function PacsPreview() {
  const [nav, setNav] = useState<PacsView>('reports')
  const [reports, setReports] = useState<PacsReport[]>(INITIAL_REPORTS)
  const [schedule, setSchedule] = useState<ScheduleRow[]>(INITIAL_SCHEDULE)
  const [personal, setPersonal] = useState<ImagingTemplate[]>(INITIAL_PERSONAL_TEMPLATES)
  const [publicTpls, setPublicTpls] = useState<ImagingTemplate[]>(INITIAL_PUBLIC_TEMPLATES)
  const [printTemplates, setPrintTemplates] = useState<PrintTemplate[]>(INITIAL_PRINT_TEMPLATES)
  const [editing, setEditing] = useState<{ id: number; from: 'reports' | 'review' } | null>(null)
  const [viewer, setViewer] = useState<{ id: number; frame: number } | null>(null)
  const [toast, showToast] = useHipToast()

  const patchReport = (id: number, patch: Partial<PacsReport>) => {
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  // 阅片器：模拟真实端的新窗口——整块画布让给黑色阅片界面
  if (viewer) {
    const report = reports.find((r) => r.id === viewer.id)
    if (report) {
      return <PacsViewer report={report} initialFrame={viewer.frame} onExit={() => setViewer(null)} />
    }
  }

  // 影像诊断编辑页：覆盖侧栏，占满内容区（镜像真实端独立路由页）
  if (editing) {
    const report = reports.find((r) => r.id === editing.id)
    if (report) {
      return (
        <HipShell workbench="临床 · 影像工作台" groups={NAV_GROUPS} active="reports" onSelect={() => {}} user={CURRENT_USER} toast={toast}>
          <ReportEditor
            key={`${report.id}-${editing.from}`}
            report={report}
            onBack={() => setEditing(null)}
            onPersist={(patch) => patchReport(report.id, patch)}
            onOpenViewer={(frame) => setViewer({ id: report.id, frame })}
            showToast={showToast}
            personal={personal}
            setPersonal={setPersonal}
            publicTpls={publicTpls}
            setPublicTpls={setPublicTpls}
            printTemplates={printTemplates}
            onManageTemplates={() => {
              setEditing(null)
              setNav('templates')
            }}
          />
        </HipShell>
      )
    }
  }

  return (
    <HipShell
      workbench="临床 · 影像工作台"
      groups={NAV_GROUPS}
      active={nav}
      onSelect={(k) => setNav(k as PacsView)}
      user={CURRENT_USER}
      toast={toast}
    >
      {nav === 'reports' && (
        <ReportsView
          reports={reports}
          onOpen={(row) => setEditing({ id: row.id, from: 'reports' })}
          showToast={showToast}
        />
      )}
      {nav === 'review' && (
        <ReviewView
          reports={reports}
          onOpen={(row) => setEditing({ id: row.id, from: 'review' })}
          onApprove={(row) => {
            patchReport(row.id, { status: 'reviewed', reviewer: CURRENT_USER.name })
            showToast(`审核通过：${row.patient} 的报告已归档（审核医师 ${CURRENT_USER.name}）。`)
          }}
          showToast={showToast}
        />
      )}
      {nav === 'worklist' && (
        <WorklistView
          onSend={(picked, date, time) => {
            const pad = (n: number) => String(n).padStart(2, '0')
            let seq = 1
            setSchedule((prev) => {
              const base = prev.reduce((m, r) => Math.max(m, r.id), 0)
              return [
                ...prev,
                ...picked.map((o, i) => ({
                  id: base + i + 1,
                  time: time || `${pad(8 + Math.floor(seq / 2))}:${pad((seq++ * 20) % 60)}`,
                  patient: o.name,
                  patientId: `P${date.replaceAll('-', '')}${String(prev.length + i + 1).padStart(3, '0')}`,
                  sex: o.sex,
                  procedure: o.item,
                  modality: 'DR',
                  station: 'DR-ROOM1',
                  status: 'SCHEDULED' as MwlStatus,
                })),
              ]
            })
            showToast(`Worklist 已发送：${picked.length} 条排期已写入（预约 ${date} ${time}），设备 C-FIND 可拉取。可在「排期管理」查看或删除排期。`)
          }}
          showToast={showToast}
        />
      )}
      {nav === 'schedule' && (
        <ScheduleView
          rows={schedule}
          onComplete={(row) => {
            setSchedule((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: 'COMPLETED' } : r)))
            showToast(`已标记完成：${row.patient} 的排期已置为已拍摄（锁定，不可取消）。`)
          }}
          onCancel={(row) => {
            setSchedule((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: 'CANCELED' } : r)))
            showToast(`已取消排期：${row.patient} 的排期已从设备列表移除（记录保留，可追溯）。`)
          }}
        />
      )}
      {nav === 'templates' && <PrintTemplatesView templates={printTemplates} setTemplates={setPrintTemplates} showToast={showToast} />}
    </HipShell>
  )
}

// ---------- 报告列表（待书写队列） ----------

function ReportsView({
  reports,
  onOpen,
  showToast,
}: {
  reports: PacsReport[]
  onOpen: (row: PacsReport) => void
  showToast: (text: string) => void
}) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const rows = useMemo(
    () =>
      reports
        .filter((r) => r.status !== 'submitted' && r.status !== 'reviewed')
        .sort((a, b) => b.date.localeCompare(a.date) || a.patient.localeCompare(b.patient)),
    [reports],
  )
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const safe = Math.min(page, totalPages)
  const pageRows = rows.slice((safe - 1) * pageSize, safe * pageSize)

  return (
    <>
      <HipHead
        title="报告列表"
        sub="临床 · 影像工作台 · 只看待书写的检查（无报告 / 草稿），写好提交后在「审核列表」流转归档；主诉可在编辑页修正，初步诊断不作为 AI 依据以免锚定。"
      />
      <div className="hip-toolbar">
        <button type="button" className="hip-btn" onClick={() => showToast('已刷新：报告列表与影像文件组已同步（演示）')}>
          <IconRefresh size={14} />
          刷新
        </button>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">共 {rows.length} 组检查</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 98 }}>检查日期</th>
              <th>患者</th>
              <th style={{ width: 100 }}>检查部位</th>
              <th style={{ width: 72 }}>图片数</th>
              <th style={{ width: 190 }}>主诉</th>
              <th style={{ width: 170 }}>初步诊断</th>
              <th style={{ width: 150 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && <HipEmptyRow colSpan={7}>没有待书写的检查；已提交的报告请到「审核列表」查看。</HipEmptyRow>}
            {pageRows.map((row) => (
              <tr key={row.id}>
                <td className="hip-num">{row.date}</td>
                <td><strong className="hip-name">{row.patient}</strong></td>
                <td>{row.bodyPart}</td>
                <td>{row.files} 张</td>
                <td className="hip-ellipsis" title={row.complaint}>{row.complaint || '—'}</td>
                <td className="hip-ellipsis" title={row.diagnosis}>{row.diagnosis || '—'}</td>
                <td>
                  <div className="hip-rowact">
                    <button type="button" className="hip-linkbtn" onClick={() => onOpen(row)}>
                      <IconPencil size={13} />
                      {row.status ? '打开' : '写诊断'}
                    </button>
                    <button
                      type="button"
                      className="hip-linkbtn subtle"
                      onClick={() => showToast(`原始图像已导出：${row.files} 个文件 · 保存至所选目录（演示）`)}
                    >
                      <IconFileDownload size={13} />
                      导出
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <HipPager
        page={safe}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${rows.length} 组检查`}
        onPage={setPage}
        onSize={(n) => { setPageSize(n); setPage(1) }}
      />
    </>
  )
}

// ---------- 审核列表 ----------

function ReviewView({
  reports,
  onOpen,
  onApprove,
  showToast,
}: {
  reports: PacsReport[]
  onOpen: (row: PacsReport) => void
  onApprove: (row: PacsReport) => void
  showToast: (text: string) => void
}) {
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'reviewed'>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const flowRows = useMemo(
    () => reports.filter((r) => r.status === 'submitted' || r.status === 'reviewed'),
    [reports],
  )
  const pending = flowRows.filter((r) => r.status === 'submitted').length
  const reviewed = flowRows.filter((r) => r.status === 'reviewed').length
  const filtered = flowRows.filter((row) => {
    if (statusFilter !== 'all' && row.status !== statusFilter) return false
    const kw = keyword.trim().toLowerCase()
    if (!kw) return true
    return [row.patient, row.bodyPart, row.impression, row.findings].some((t) => t.toLowerCase().includes(kw))
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safe = Math.min(page, totalPages)
  const pageRows = filtered.slice((safe - 1) * pageSize, safe * pageSize)

  return (
    <>
      <HipHead
        title="审核列表"
        sub="临床 · 影像工作台 · 报告列表书写提交后流转至此；通过后归档（审核医师留痕）。已审核报告点「打开」即可直接修改，保存后审核医师更新为当前用户。可按报告状态与患者姓名 / 检查部位 / 印象 / 所见筛选。"
        icon={<IconClipboardCheck size={18} />}
      />
      <div className="hip-filter">
        <label className="hip-field" style={{ width: 240 }}>
          <span>患者 / 部位 / 印象 / 所见</span>
          <input className="hip-input" value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} placeholder="输入关键字筛选" />
        </label>
        <label className="hip-field" style={{ width: 120 }}>
          <span>状态</span>
          <select className="hip-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as 'all' | 'submitted' | 'reviewed'); setPage(1) }}>
            <option value="all">全部</option>
            <option value="submitted">待审核</option>
            <option value="reviewed">已审核</option>
          </select>
        </label>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">待审核 {pending} · 已审核 {reviewed}</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 98 }}>检查日期</th>
              <th style={{ width: 82 }}>患者</th>
              <th style={{ width: 88 }}>检查部位</th>
              <th style={{ width: 140 }}>主诉</th>
              <th style={{ width: 200 }}>印象</th>
              <th style={{ width: 74 }}>状态</th>
              <th style={{ width: 80 }}>审核医师</th>
              <th style={{ width: 130 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <HipEmptyRow colSpan={8}>
                {flowRows.length === 0 ? '暂无待审核 / 已审核的报告；在报告列表「写诊断」并提交后，报告会流转到这里。' : '没有符合搜索条件的报告。'}
              </HipEmptyRow>
            )}
            {pageRows.map((row) => (
              <tr key={row.id}>
                <td className="hip-num">{row.date}</td>
                <td><strong className="hip-name">{row.patient}</strong></td>
                <td>{row.bodyPart}</td>
                <td className="hip-ellipsis" title={row.complaint}>{row.complaint || '—'}</td>
                <td className="hip-ellipsis" title={row.impression}>{row.impression || '—'}</td>
                <td>
                  <HipChip tone={row.status === 'reviewed' ? 'ok' : 'info'}>{STATUS_LABEL[row.status ?? 'draft']}</HipChip>
                </td>
                <td>{row.reviewer?.trim() || '—'}</td>
                <td>
                  <div className="hip-rowact">
                    <button type="button" className="hip-linkbtn" onClick={() => onOpen(row)}>
                      <IconPencil size={13} />
                      打开
                    </button>
                    {row.status === 'submitted' && (
                      <button type="button" className="hip-linkbtn" onClick={() => onApprove(row)}>
                        <IconCircleCheck size={13} />
                        通过
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <HipPager
        page={safe}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${filtered.length} 条报告`}
        onPage={setPage}
        onSize={(n) => { setPageSize(n); setPage(1) }}
      />
    </>
  )
}

// ---------- Worklist（HIS 待检查列表 → 发送 Worklist） ----------

function WorklistView({
  onSend,
  showToast,
}: {
  onSend: (picked: WorklistOrder[], date: string, time: string) => void
  showToast: (text: string) => void
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState('2026-12-19')
  const [time, setTime] = useState('10:30')
  const [keyword, setKeyword] = useState('')

  const filtered = MOCK_ORDERS.filter((o) => !keyword.trim() || o.name.includes(keyword.trim()))
  const picked = filtered.filter((o) => selected.has(o.yjxh))
  const allChecked = filtered.length > 0 && picked.length === filtered.length
  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <>
      <HipHead
        title="Worklist"
        sub="临床 · 影像工作台 · HIS 待检查列表，勾选后发送设备 Worklist（可选预约日期与时间；以医技序号 YJXH 区分）。只发送排期，不向 HIS 计费、不消除医嘱；同一检查可重复发送，排期删除请到「排期管理」。"
      />
      <div className="hip-toolbar">
        <label className="hip-search">
          <IconSearch size={14} />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="按患者姓名筛选" aria-label="按患者姓名筛选" />
        </label>
        <span className="hip-toolbar-spacer" />
        <button type="button" className="hip-btn" disabled={picked.length === 0} onClick={() => setOpen(true)}>
          <IconRadio size={14} />
          发送 Worklist（{picked.length}）
        </button>
        <button type="button" className="hip-btn ghost" onClick={() => showToast('已刷新：HIS 待检查列表已同步（演示）')}>
          <IconRefresh size={14} />
          刷新
        </button>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 34 }}>
                <input
                  type="checkbox"
                  aria-label="全选当前页"
                  checked={allChecked}
                  onChange={(e) => setSelected(e.target.checked ? new Set(filtered.map((o) => o.yjxh)) : new Set())}
                />
              </th>
              <th style={{ width: 84 }}>姓名</th>
              <th style={{ width: 48 }}>性别</th>
              <th style={{ width: 58 }}>年龄</th>
              <th>检查项目</th>
              <th style={{ width: 130 }}>诊断</th>
              <th style={{ width: 150 }}>主诉</th>
              <th style={{ width: 84 }}>开单科室</th>
              <th style={{ width: 118 }}>开单时间</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <HipEmptyRow colSpan={9}>没有待发送 Worklist 的检查</HipEmptyRow>}
            {filtered.map((o) => (
              <tr key={o.yjxh} className={selected.has(o.yjxh) ? 'is-picked' : undefined}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${o.name} 的 ${o.item}`}
                    checked={selected.has(o.yjxh)}
                    onChange={() => toggle(o.yjxh)}
                  />
                </td>
                <td><strong className="hip-name">{o.name}</strong></td>
                <td>{o.sex}</td>
                <td>{o.age}</td>
                <td className="hip-ellipsis" title={o.item}>{o.item}</td>
                <td className="hip-ellipsis" title={o.diag}>{o.diag}</td>
                <td className="hip-ellipsis" title={o.complaint}>{o.complaint}</td>
                <td>{o.dept}</td>
                <td className="hip-num">{o.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <HipPager
        page={1}
        totalPages={1}
        pageSize={20}
        options={[20]}
        summary={`共 ${filtered.length} 条 · 已勾选 ${picked.length} 条`}
        onPage={() => {}}
      />

      {open && (
        <HipModal title="发送 Worklist" onClose={() => setOpen(false)} width={460}>
          <div className="hip-modal-body">
            <p className="hip-p">
              将为 {picked.length} 条检查写入设备排期（MWL），设备 C-FIND 可拉取；不向 HIS 计费、不消除医嘱，同一检查可重复发送。设备只显示当天的排期，预约未来日期的检查会在当天出现在设备列表。发送后可在「排期管理」查看或删除排期。
            </p>
            <div className="hip-form2">
              <label className="hip-field">
                <span>预约日期</span>
                <input type="date" className="hip-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label className="hip-field">
                <span>预约时间</span>
                <input type="time" className="hip-input" value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
            </div>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setOpen(false)}>取消</button>
              <button
                type="button"
                className="hip-btn"
                onClick={() => {
                  onSend(picked, date, time)
                  setSelected(new Set())
                  setOpen(false)
                }}
              >
                确认发送
              </button>
            </div>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------- 排期管理 ----------

function ScheduleView({
  rows,
  onComplete,
  onCancel,
}: {
  rows: ScheduleRow[]
  onComplete: (row: ScheduleRow) => void
  onCancel: (row: ScheduleRow) => void
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | MwlStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [cancelTarget, setCancelTarget] = useState<ScheduleRow | null>(null)

  const filtered = rows.filter((r) => statusFilter === 'all' || r.status === statusFilter)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safe = Math.min(page, totalPages)
  const pageRows = filtered.slice((safe - 1) * pageSize, safe * pageSize)

  const toneOf = (s: MwlStatus) => (s === 'COMPLETED' ? 'ok' : s === 'CANCELED' ? 'mute' : 'info')

  return (
    <>
      <HipHead
        title="排期管理"
        sub="临床 · 影像工作台 · 已发送 Worklist 的设备排期（与设备 C-FIND 同源）。取消 = 标记不删，设备即刻查不到；已拍摄（C-STORE 自动完成或人工补标）已锁定，不可取消。"
        icon={<IconCalendarClock size={18} />}
      />
      <div className="hip-filter">
        <label className="hip-field" style={{ width: 150 }}>
          <span>排期日期</span>
          <input type="date" className="hip-input" defaultValue="2026-12-19" aria-label="排期日期" />
        </label>
        <label className="hip-field" style={{ width: 128 }}>
          <span>状态</span>
          <select className="hip-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as 'all' | MwlStatus); setPage(1) }}>
            <option value="all">全部状态</option>
            <option value="SCHEDULED">待拍摄</option>
            <option value="COMPLETED">已拍摄</option>
            <option value="CANCELED">已取消</option>
          </select>
        </label>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">共 {rows.length} 条 · 筛选后 {filtered.length} 条</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 76 }}>预约时间</th>
              <th style={{ width: 150 }}>患者</th>
              <th>检查项目</th>
              <th style={{ width: 58 }}>模态</th>
              <th style={{ width: 96 }}>设备</th>
              <th style={{ width: 76 }}>状态</th>
              <th style={{ width: 150 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && <HipEmptyRow colSpan={7}>没有符合筛选条件的排期。</HipEmptyRow>}
            {pageRows.map((row) => (
              <tr key={row.id}>
                <td className="hip-num">{row.time}</td>
                <td>
                  <strong className="hip-name">{row.patient}</strong>
                  <span className="hip-subline">{row.patientId} · {row.sex}</span>
                </td>
                <td className="hip-ellipsis" title={row.procedure}>{row.procedure}</td>
                <td>{row.modality}</td>
                <td>{row.station || '全部设备'}</td>
                <td><HipChip tone={toneOf(row.status)}>{MWL_STATUS_LABEL[row.status]}</HipChip></td>
                <td>
                  {row.status === 'SCHEDULED' ? (
                    <div className="hip-rowact">
                      <button type="button" className="hip-linkbtn" onClick={() => onComplete(row)}>
                        <IconCircleCheck size={13} />
                        补标完成
                      </button>
                      <button type="button" className="hip-linkbtn danger" onClick={() => setCancelTarget(row)}>
                        <IconCircleX size={13} />
                        取消
                      </button>
                    </div>
                  ) : (
                    <span className="hip-dim">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <HipPager
        page={safe}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${rows.length} 条 · 筛选后 ${filtered.length} 条`}
        onPage={setPage}
        onSize={(n) => { setPageSize(n); setPage(1) }}
      />

      {cancelTarget && (
        <HipModal title="取消排期" onClose={() => setCancelTarget(null)} width={420}>
          <div className="hip-modal-body">
            <p className="hip-p">
              确定取消 {cancelTarget.patient} {cancelTarget.time} 的排期？取消后设备即刻查不到；记录保留可追溯。已拍摄的排期无法取消。
            </p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setCancelTarget(null)}>保留</button>
              <button
                type="button"
                className="hip-btn danger"
                onClick={() => {
                  onCancel(cancelTarget)
                  setCancelTarget(null)
                }}
              >
                确认取消
              </button>
            </div>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------- 影像诊断（报告编辑页） ----------

function ReportEditor({
  report,
  onBack,
  onPersist,
  onOpenViewer,
  showToast,
  personal,
  setPersonal,
  publicTpls,
  setPublicTpls,
  printTemplates,
  onManageTemplates,
}: {
  report: PacsReport
  onBack: () => void
  onPersist: (patch: Partial<PacsReport>) => void
  onOpenViewer: (frame: number) => void
  showToast: (text: string) => void
  personal: ImagingTemplate[]
  setPersonal: (next: ImagingTemplate[]) => void
  publicTpls: ImagingTemplate[]
  setPublicTpls: (next: ImagingTemplate[]) => void
  /** 打印模板（根组件持有，模板页保存后打印弹窗即刻生效） */
  printTemplates: PrintTemplate[]
  onManageTemplates: () => void
}) {
  const [status, setStatus] = useState<ReportStatus>(report.status ?? 'draft')
  const [findings, setFindings] = useState(report.findings)
  const [impression, setImpression] = useState(report.impression)
  const [positive, setPositive] = useState(report.positive)
  const [complaint, setComplaint] = useState(report.complaint)
  const [diagnosis, setDiagnosis] = useState(report.diagnosis)
  const [author, setAuthor] = useState(report.author)
  const [reviewer, setReviewer] = useState(report.reviewer)
  const [printOpen, setPrintOpen] = useState(false)
  const [orderEditOpen, setOrderEditOpen] = useState(false)
  const [confirmSave, setConfirmSave] = useState<'submitted' | 'reviewed' | null>(null)
  const idPrefix = `pacs-${report.id}`

  const persist = (patch: Partial<PacsReport>) => {
    const next: Partial<PacsReport> = {
      findings, impression, positive, complaint: complaint.trim(), diagnosis: diagnosis.trim(), ...patch,
    }
    onPersist(next)
  }

  const requireContent = () => {
    if (!findings.trim() || !impression.trim()) {
      showToast('影像表现与诊断意见均不能为空')
      return false
    }
    return true
  }

  const applyTemplate = (tpl: ImagingTemplate, mode: 'insert' | 'overwrite') => {
    if (mode === 'overwrite') {
      setFindings(tpl.findings)
      if (tpl.impression.trim()) setImpression(tpl.impression)
    } else {
      setFindings((prev) => (prev ? `${prev}\n${tpl.findings}` : tpl.findings))
      if (tpl.impression.trim()) setImpression((prev) => (prev ? `${prev}\n${tpl.impression}` : tpl.impression))
    }
    showToast(`已${mode === 'overwrite' ? '覆盖' : '插入'}模板：${tpl.name}`)
  }

  const handleSaveDraft = () => {
    persist({ status, author: author || CURRENT_USER.name })
    if (!author) setAuthor(CURRENT_USER.name)
    showToast('已保存：报告内容已保存到服务器（演示）。')
  }

  const handleSubmit = () => {
    if (!requireContent()) return
    persist({ status: 'submitted', author: author || CURRENT_USER.name })
    setStatus('submitted')
    if (!author) setAuthor(CURRENT_USER.name)
    showToast('报告已提交：等待审核医生审核。')
  }

  const handleSubmitAndReview = () => {
    if (!requireContent()) return
    persist({ status: 'reviewed', author: author || CURRENT_USER.name, reviewer: CURRENT_USER.name })
    setStatus('reviewed')
    if (!author) setAuthor(CURRENT_USER.name)
    setReviewer(CURRENT_USER.name)
    showToast('报告已提交并审核完成：报告已保存并归档。')
  }

  const handleApprove = () => {
    persist({ status: 'reviewed', author: author || CURRENT_USER.name, reviewer: CURRENT_USER.name })
    setStatus('reviewed')
    setReviewer(CURRENT_USER.name)
    showToast('审核通过：报告已归档。')
  }

  const handleSaveReviewed = () => {
    if (!requireContent()) return
    persist({ status: 'reviewed', author: author || CURRENT_USER.name, reviewer: CURRENT_USER.name })
    setReviewer(CURRENT_USER.name)
    showToast(`已保存：审核医师已更新为 ${CURRENT_USER.name}。`)
  }

  const infoRows: [string, string][] = [
    ['患者姓名', report.patient],
    ['检查日期', report.date],
    ['影像文件', `${report.files} 个`],
    ['检查部位', report.bodyPart],
    ['报告医师', author || '—'],
    ['审核医师', reviewer || '—'],
    ['主诉', complaint.trim() || '—'],
    ['初步诊断', diagnosis.trim() || '—'],
  ]

  return (
    <div className="pacs-editor">
      <div className="pacs-editor-top">
        <div className="pacs-editor-title">
          <h4>影像诊断 / {report.patient}</h4>
          <HipChip tone="mute">{STATUS_LABEL[status]}</HipChip>
          <HipChip tone={positive ? 'primary' : 'mute'}>{positive ? '阳性' : '阴性'}</HipChip>
          <span className="hip-dim">检查日期 {report.date}</span>
        </div>
        <div className="hip-toolbar">
          <button
            type="button"
            className="hip-btn ghost"
            disabled={!findings.trim() || !impression.trim()}
            onClick={() => setPrintOpen(true)}
          >
            <IconPrinter size={14} />
            打印报告
          </button>
          <button type="button" className="hip-btn ghost" onClick={onBack}>
            <IconArrowLeft size={14} />
            返回列表
          </button>
        </div>
      </div>

      <div className="pacs-editor-body">
        {/* 左：检查信息 + 关联影像 */}
        <aside className="pacs-editor-aside">
          <div className="pacs-card">
            <div className="pacs-card-head">
              <span><IconPhoto size={14} />检查信息</span>
              <button type="button" className="hip-linkbtn" onClick={() => setOrderEditOpen(true)}>
                <IconPencil size={13} />
                修正
              </button>
            </div>
            <dl className="pacs-dl">
              {infoRows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd title={v === '—' ? undefined : v}>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="pacs-hint">主诉与初步诊断预填自门诊医嘱，检查部位自动读自影像文件；点「修正」可改正主诉 / 初步诊断并立即保存，不影响报告状态。</p>
          </div>
          <div className="pacs-card">
            <div className="pacs-card-head">
              <span><IconPhoto size={14} />关联影像（{report.files}）</span>
            </div>
            <div className="pacs-thumbs">
              {Array.from({ length: report.files }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="pacs-thumb"
                  title={`点击第 ${i + 1} 张进入阅片器`}
                  onClick={() => onOpenViewer(i)}
                >
                  <MockXray variant={report.id + i} kind={xrayKindOf(report.bodyPart)} />
                  <span>序列{i + 1}</span>
                </button>
              ))}
            </div>
            <p className="pacs-hint">点击缩略图进入阅片器（模拟真实端新窗口打开）。</p>
          </div>
        </aside>

        {/* 中：报告书写 */}
        <section className="pacs-editor-main">
          <div className="pacs-formrow">
            <label htmlFor={`${idPrefix}-findings`}>
              <i>*</i> 影像表现：
            </label>
            <textarea
              id={`${idPrefix}-findings`}
              className="hip-tarea"
              rows={9}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="对照上方影像输入影像表现，可在右侧模板中选择后插入"
            />
          </div>
          <div className="pacs-formrow">
            <div className="pacs-formrow-head">
              <label htmlFor={`${idPrefix}-impression`}>
                <i>*</i> 诊断意见：
              </label>
              <div className="hip-seg" role="group" aria-label="阳性判定">
                <button type="button" className={positive ? 'is-on' : ''} onClick={() => setPositive(true)}>阳性</button>
                <button type="button" className={!positive ? 'is-on' : ''} onClick={() => setPositive(false)}>阴性</button>
              </div>
            </div>
            <textarea
              id={`${idPrefix}-impression`}
              className="hip-tarea"
              rows={5}
              value={impression}
              onChange={(e) => setImpression(e.target.value)}
              placeholder="自由填写诊断意见，阳性 / 阴性经上方开关标注"
            />
            <p className="pacs-hint">所见与印象自由填写；阳性判定由医生手动标注，历史检索按文本语义匹配，无需固定措辞。</p>
          </div>
          <div className="pacs-actions">
            {status === 'draft' && (
              <>
                <button type="button" className="hip-btn ghost" onClick={handleSaveDraft}>暂存</button>
                <button type="button" className="hip-btn" onClick={handleSubmit}>提交报告</button>
                <button type="button" className="hip-btn" onClick={handleSubmitAndReview}>提交并审核</button>
              </>
            )}
            {status === 'submitted' && (
              <>
                <button type="button" className="hip-btn ghost" onClick={() => setConfirmSave('submitted')}>保存修改</button>
                <button type="button" className="hip-btn" onClick={handleApprove}>审核通过</button>
              </>
            )}
            {status === 'reviewed' && (
              <button type="button" className="hip-btn" onClick={() => setConfirmSave('reviewed')}>保存修改</button>
            )}
          </div>
        </section>

        {/* 右：模板面板 */}
        <aside className="pacs-editor-tpl">
          <TemplatePanel
            personal={personal}
            setPersonal={setPersonal}
            publicTpls={publicTpls}
            setPublicTpls={setPublicTpls}
            onApply={applyTemplate}
            showToast={showToast}
          />
        </aside>
      </div>

      {confirmSave && (
        <HipModal
          title="确认覆盖报告"
          onClose={() => setConfirmSave(null)}
          width={420}
        >
          <div className="hip-modal-body">
            <p className="hip-p">保存修改将覆盖当前报告内容，是否确认？</p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setConfirmSave(null)}>取消</button>
              <button
                type="button"
                className="hip-btn"
                onClick={() => {
                  const target = confirmSave
                  setConfirmSave(null)
                  if (target === 'submitted') handleSaveDraft()
                  else handleSaveReviewed()
                }}
              >
                确认覆盖
              </button>
            </div>
          </div>
        </HipModal>
      )}

      {orderEditOpen && (
        <OrderEditModal
          complaint={complaint}
          diagnosis={diagnosis}
          onClose={() => setOrderEditOpen(false)}
          onSave={(c, d) => {
            setComplaint(c)
            setDiagnosis(d)
            persist({ complaint: c.trim(), diagnosis: d.trim() })
            setOrderEditOpen(false)
            showToast('门诊信息已修正：主诉与初步诊断已保存。')
          }}
        />
      )}

      {printOpen && (
        <PrintReportDialog
          input={{
            patient: report.patient,
            date: report.date,
            bodyPart: report.bodyPart,
            complaint,
            diagnosis,
            findings,
            impression,
            positive,
            status,
            author: author || CURRENT_USER.name,
            reviewer,
          }}
          templates={printTemplates}
          onManageTemplates={() => {
            setPrintOpen(false)
            onManageTemplates()
          }}
          onClose={() => setPrintOpen(false)}
          onPrinted={() => {
            setPrintOpen(false)
            showToast('打印任务已发送：A4 纵向 · 1 份（演示）')
          }}
        />
      )}
      </div>
  )
}

function OrderEditModal({
  complaint,
  diagnosis,
  onClose,
  onSave,
}: {
  complaint: string
  diagnosis: string
  onClose: () => void
  onSave: (complaint: string, diagnosis: string) => void
}) {
  const [c, setC] = useState(complaint)
  const [d, setD] = useState(diagnosis)
  return (
    <HipModal title="修正门诊信息" onClose={onClose} width={460}>
      <div className="hip-modal-body">
        <label className="hip-field">
          <span>主诉</span>
          <input className="hip-input" value={c} onChange={(e) => setC(e.target.value)} placeholder="门诊主诉" />
        </label>
        <label className="hip-field">
          <span>初步诊断</span>
          <input className="hip-input" value={d} onChange={(e) => setD(e.target.value)} placeholder="门诊初步诊断" />
        </label>
        <p className="pacs-hint">检查部位自动读自影像文件，不在此处编辑；确认即保存，不改报告状态。</p>
        <div className="hip-modal-foot">
          <button type="button" className="hip-btn ghost" onClick={onClose}>取消</button>
          <button type="button" className="hip-btn" onClick={() => onSave(c, d)}>保存</button>
        </div>
      </div>
    </HipModal>
  )
}

// ---------- 打印模板：元素渲染（画布 / 预览 / 打印共用同一渲染路径） ----------

/** 单个模板元素的渲染：文字 / 信息行(网格) / 图片 / 分隔线 */
function ItemBody({ item, variables, editable }: { item: PrintItem; variables: ReportVariables; editable: boolean }) {
  if (item.kind === 'text') {
    return (
      <div
        className="pt-text"
        style={{
          minHeight: `${item.h}mm`,
          padding: `${item.padTop}mm ${item.padRight}mm ${item.padBottom}mm ${item.padLeft}mm`,
          fontSize: `${item.fontSize}pt`,
          fontWeight: item.bold ? 700 : 400,
          textAlign: item.align,
          justifyContent: item.valign === 'middle' ? 'center' : item.valign === 'bottom' ? 'flex-end' : 'flex-start',
        }}
      >
        {interpolate(item.text, variables)}
      </div>
    )
  }
  if (item.kind === 'grid') {
    const total = Math.max(1, item.columns.reduce((sum, c) => sum + Math.max(1, c.span || 1), 0))
    return (
      <div
        className="pt-grid"
        style={{ minHeight: `${item.h}mm`, fontSize: `${item.fontSize}pt`, gridTemplateColumns: `repeat(${total}, 1fr)` }}
      >
        {item.columns.map((col, i) => {
          // 标题留空时用变量中文名兜底：信息行永不缺 label
          const label = col.title || variableLabel(col.key)
          return (
            <div key={i} style={{ gridColumn: `span ${Math.max(1, col.span || 1)}` }}>
              {label && <strong>{label}：</strong>}
              {interpolate(`{{${col.key}}}`, variables)}
            </div>
          )
        })}
      </div>
    )
  }
  if (item.kind === 'logo') {
    if (!item.src) {
      if (!editable) return null
      return (
        <div className="pt-logo-empty" style={{ width: `${item.w}mm`, height: `${item.h > 0 ? item.h : Math.round(item.w * 0.6)}mm` }}>
          未设置图片
        </div>
      )
    }
    return (
      <img
        className="pt-logo"
        src={item.src}
        alt=""
        style={{ width: `${item.w}mm`, height: item.h > 0 ? `${item.h}mm` : undefined }}
      />
    )
  }
  return <hr className="pt-rule" />
}

/** A4 纸面：元素按「页边距内缘」绝对定位；传入 onSelect 即进入画布编辑形态（虚线框 + 选中态 + 空画布提示） */
function PrintPaper({
  items,
  padding,
  variables,
  selectedId,
  onSelect,
  guide,
}: {
  items: PrintItem[]
  padding: PagePadding
  variables: ReportVariables
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  guide?: boolean
}) {
  return (
    <div className="pt-paper" onClick={onSelect ? () => onSelect(null) : undefined}>
      {guide && (
        <div
          aria-hidden="true"
          className="pt-guide"
          style={{
            top: `${padding.top}mm`,
            left: `${padding.left}mm`,
            right: `${padding.right}mm`,
            bottom: `${padding.bottom}mm`,
          }}
        />
      )}
      {onSelect && items.length === 0 && <p className="pt-empty">画布为空：点顶部「插入」添加文字 / 信息行 / 图片 / 分隔线</p>}
      {items.map((item) => {
        const style: CSSProperties = {
          position: 'absolute',
          left: contentLeft(padding, item.x),
          top: `${Math.round((padding.top + item.y) * 100) / 100}mm`,
          width: item.kind === 'logo' ? `${item.w}mm` : contentWidth(padding, item.w),
          zIndex: item.kind === 'logo' ? 3 : 1,
        }
        if (!onSelect) {
          return (
            <div key={item.id} className="pt-item" style={style}>
              <ItemBody item={item} variables={variables} editable={false} />
            </div>
          )
        }
        const on = item.id === selectedId
        return (
          <div
            key={item.id}
            className={`pt-item pt-item-ed${on ? ' is-sel' : ''}`}
            style={style}
            data-iid={item.id}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(item.id)
            }}
          >
            <ItemBody item={item} variables={variables} editable />
          </div>
        )
      })}
    </div>
  )
}

/** 把整张 A4 纸面按容器尺寸等比缩放（设计器画布 / 预览弹窗 / 打印弹窗共用） */
function PrintPaperFit(props: {
  items: PrintItem[]
  padding: PagePadding
  variables: ReportVariables
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  guide?: boolean
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(0.5)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth - 20
      const h = el.clientHeight - 20
      if (w <= 0 || h <= 0) return
      setScale(Math.max(0.2, Math.min(1.2, Math.min(w / A4_PX_W, h / A4_PX_H))))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="pt-fit">
      <div className="pt-fit-inner" style={{ width: A4_PX_W * scale, height: A4_PX_H * scale }}>
        <div style={{ width: A4_PX_W, height: A4_PX_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <PrintPaper {...props} />
        </div>
      </div>
    </div>
  )
}

/** 报告打印弹窗：选模板 → 用当前报告真实数据编译模板（变量处替换为实际内容） */
function PrintReportDialog({
  input,
  templates,
  onManageTemplates,
  onClose,
  onPrinted,
}: {
  input: ReportPrintInput
  templates: PrintTemplate[]
  onManageTemplates: () => void
  onClose: () => void
  onPrinted: () => void
}) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const selected = templates.find((t) => t.id === templateId) ?? templates[0] ?? null
  const variables = buildReportVariables(input)
  return (
    <HipModal title={`打印影像报告 · ${input.patient} · ${input.date}`} onClose={onClose} width={580}>
      <div className="pacs-pt-printbar">
        <select
          className="hip-input"
          aria-label="打印模板"
          value={selected?.id ?? ''}
          onChange={(e) => setTemplateId(e.target.value)}
          disabled={templates.length === 0}
        >
          {templates.length === 0 && <option value="">暂无模板</option>}
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button type="button" className="hip-linkbtn" onClick={onManageTemplates}>
          <IconSettings size={13} />
          管理模板
        </button>
        <span className="hip-toolbar-spacer" />
        <span className="hip-dim">A4 纵向，长报告自动分页</span>
      </div>
      <div className="pacs-pt-printbody">
        {selected ? (
          <PrintPaperFit items={selected.items} padding={selected.padding} variables={variables} />
        ) : (
          <p className="pacs-pt-notpl">没有可用的打印模板；点「管理模板」新建一个。</p>
        )}
      </div>
      <div className="hip-modal-foot" style={{ padding: '0 4px 4px' }}>
        <button type="button" className="hip-btn ghost" onClick={onClose}>
          关闭
        </button>
        <button type="button" className="hip-btn" disabled={!selected} onClick={onPrinted}>
          <IconPrinter size={14} />
          打印
        </button>
      </div>
    </HipModal>
  )
}

// ---------- 模板面板（个人 / 公共） ----------

function TemplatePanel({
  personal,
  setPersonal,
  publicTpls,
  setPublicTpls,
  onApply,
  showToast,
}: {
  personal: ImagingTemplate[]
  setPersonal: (next: ImagingTemplate[]) => void
  publicTpls: ImagingTemplate[]
  setPublicTpls: (next: ImagingTemplate[]) => void
  onApply: (tpl: ImagingTemplate, mode: 'insert' | 'overwrite') => void
  showToast: (text: string) => void
}) {
  const [scope, setScope] = useState<'personal' | 'public'>('personal')
  const [keyword, setKeyword] = useState('')
  const [editing, setEditing] = useState<{ id?: string; name: string; findings: string; impression: string } | null>(null)
  const list = scope === 'personal' ? personal : publicTpls
  const scoped = list.filter((t) => !keyword.trim() || t.name.includes(keyword.trim()))

  const saveEdit = () => {
    if (!editing) return
    if (!editing.name.trim() || !editing.findings.trim()) {
      showToast('模板名称与影像表现不能为空')
      return
    }
    if (editing.id) {
      setPersonal(personal.map((t) => (t.id === editing.id ? { ...t, name: editing.name.trim(), findings: editing.findings, impression: editing.impression } : t)))
      showToast('模板已更新')
    } else {
      setPersonal([...personal, { id: `p-${Date.now()}`, name: editing.name.trim(), findings: editing.findings, impression: editing.impression }])
      showToast('模板已新建')
    }
    setEditing(null)
  }

  return (
    <div className="pacs-tpl">
      <div className="hip-seg full" role="group" aria-label="模板范围">
        <button type="button" className={scope === 'personal' ? 'is-on' : ''} onClick={() => setScope('personal')}>个人模板</button>
        <button type="button" className={scope === 'public' ? 'is-on' : ''} onClick={() => setScope('public')}>公共模板</button>
      </div>
      <div className="pacs-tpl-search">
        <input
          className="hip-input"
          placeholder="输入模板关键字"
          aria-label="搜索模板"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        {scope === 'personal' ? (
          <button type="button" className="hip-btn ghost sm" onClick={() => setEditing({ name: '', findings: '', impression: '' })}>
            <IconPlus size={13} />
            新建
          </button>
        ) : (
          <button type="button" className="hip-btn ghost sm" onClick={() => showToast('公共模板已刷新（演示）')}>
            <IconRefresh size={13} />
            刷新
          </button>
        )}
      </div>
      <div className="pacs-tpl-list">
        {scoped.length === 0 && (
          <p className="pacs-tpl-empty">
            {scope === 'personal' ? '没有匹配的个人模板；点「新建」创建，或清空关键字。' : '没有匹配的公共模板；可在个人模板上「发布」。'}
          </p>
        )}
        {scoped.map((t) => (
          <div key={t.id} className="pacs-tpl-item">
            <div className="pacs-tpl-item-head">
              <strong title={t.name}>{t.name}</strong>
              {scope === 'public' && t.author && <i>{t.author}</i>}
            </div>
            <p>{t.findings}</p>
            {t.impression && <p><span>印象：</span>{t.impression}</p>}
            <div className="pacs-tpl-item-foot">
              <div>
                <button type="button" className="hip-btn ghost sm" onClick={() => onApply(t, 'insert')}>插入</button>
                <button type="button" className="hip-btn sm" onClick={() => onApply(t, 'overwrite')}>覆盖</button>
              </div>
              {scope === 'personal' ? (
                <span className="pacs-tpl-ops">
                  <button type="button" className="hip-linkbtn subtle" title="编辑" aria-label={`编辑模板 ${t.name}`} onClick={() => setEditing({ id: t.id, name: t.name, findings: t.findings, impression: t.impression })}>
                    <IconPencil size={13} />
                  </button>
                  <button type="button" className="hip-linkbtn subtle" title="删除" aria-label={`删除模板 ${t.name}`} onClick={() => { setPersonal(personal.filter((x) => x.id !== t.id)); showToast('个人模板已删除') }}>
                    <IconTrash size={13} />
                  </button>
                  <button
                    type="button"
                    className="hip-linkbtn"
                    title="发布到公共模板"
                    onClick={() => {
                      setPublicTpls([...publicTpls, { id: `pub-${Date.now()}`, name: t.name, findings: t.findings, impression: t.impression, author: CURRENT_USER.name }])
                      showToast(`已发布为公共模板：所有医技人员可见（演示）。`)
                    }}
                  >
                    发布
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="hip-linkbtn danger"
                  onClick={() => { setPublicTpls(publicTpls.filter((x) => x.id !== t.id)); showToast('公共模板已删除') }}
                >
                  <IconTrash size={13} />
                  删除
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <HipModal title={editing.id ? '编辑个人模板' : '新建个人模板'} onClose={() => setEditing(null)} width={520}>
          <div className="hip-modal-body">
            <label className="hip-field">
              <span>模板名称</span>
              <input className="hip-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="如：胸部正位·外伤" />
            </label>
            <label className="hip-field">
              <span>影像表现</span>
              <textarea className="hip-tarea" rows={6} value={editing.findings} onChange={(e) => setEditing({ ...editing, findings: e.target.value })} placeholder="插入时写入「影像表现」" />
            </label>
            <label className="hip-field">
              <span>诊断意见（选填）</span>
              <textarea className="hip-tarea" rows={3} value={editing.impression} onChange={(e) => setEditing({ ...editing, impression: e.target.value })} placeholder="选填；随模板保存在本机" />
            </label>
            <p className="pacs-hint">个人模板仅保存在本机，换设备不同步。</p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setEditing(null)}>取消</button>
              <button type="button" className="hip-btn" onClick={saveEdit}>保存</button>
            </div>
          </div>
        </HipModal>
      )}
    </div>
  )
}

// ---------- 打印模板（列表 + 模板设计器） ----------

function PrintTemplatesView({
  templates,
  setTemplates,
  showToast,
}: {
  templates: PrintTemplate[]
  setTemplates: (next: PrintTemplate[]) => void
  showToast: (text: string) => void
}) {
  const [editing, setEditing] = useState<PrintTemplate | null>(null)

  if (editing) {
    const isNew = !templates.some((t) => t.id === editing.id)
    return (
      <PrintTemplateDesigner
        key={editing.id}
        initial={editing}
        onBack={() => setEditing(null)}
        onSave={(next) => {
          setTemplates(isNew ? [next, ...templates] : templates.map((t) => (t.id === next.id ? next : t)))
          setEditing(null)
          showToast(`模板已保存：${next.name}`)
        }}
        showToast={showToast}
      />
    )
  }

  return (
    <>
      <HipHead
        title="打印模板"
        sub="临床 · 影像工作台 · 影像报告打印模板：报告打印固定输出 A4 纵向；模板由文字 / 信息行 / 图片 / 分隔线元素组成。文字里写的是映射变量（{{key}}），设计器画布与预览只显示 key，打印时才替换为报告真实数据。"
        icon={<IconPrinter size={18} />}
      />
      <div className="hip-toolbar">
        <button
          type="button"
          className="hip-btn"
          onClick={() => setEditing({ id: `pt-${Date.now()}`, name: '', items: [], padding: { ...DEFAULT_PADDING }, updated: '' })}
        >
          <IconPlus size={14} />
          新建模板
        </button>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">共 {templates.length} 个模板</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th>模板名称</th>
              <th style={{ width: 100 }}>元素</th>
              <th style={{ width: 140 }}>更新时间</th>
              <th style={{ width: 120 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {templates.length === 0 && <HipEmptyRow colSpan={4}>还没有打印模板；点上方「新建模板」创建一个。</HipEmptyRow>}
            {templates.map((t) => (
              <tr key={t.id}>
                <td>
                  <strong className="hip-name">{t.name}</strong>
                </td>
                <td>{t.items.length} 个元素</td>
                <td className="hip-num">{t.updated || '—'}</td>
                <td>
                  <div className="hip-rowact">
                    <button type="button" className="hip-linkbtn" onClick={() => setEditing(cloneTemplate(t))}>
                      <IconPencil size={13} />
                      编辑
                    </button>
                    <button
                      type="button"
                      className="hip-linkbtn danger"
                      onClick={() => {
                        setTemplates(templates.filter((x) => x.id !== t.id))
                        showToast(`已删除模板：${t.name}`)
                      }}
                    >
                      <IconTrash size={13} />
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** 「− 值 +」步进数字输入（页面边距 / 元素坐标与尺寸共用） */
function NumStepper({
  label,
  value,
  onChange,
  min = 0,
  max = 300,
  step = 1,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v * 100) / 100))
  return (
    <div className="pacs-pt-num">
      <span className="pacs-pt-num-label">{label}</span>
      <div className="pacs-pt-num-ctl">
        <button type="button" aria-label={`${label} 减少`} onClick={() => onChange(clamp(value - step))}>
          −
        </button>
        <input
          type="number"
          aria-label={label}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const n = Number(e.target.value)
            if (Number.isFinite(n)) onChange(clamp(n))
          }}
        />
        <button type="button" aria-label={`${label} 增加`} onClick={() => onChange(clamp(value + step))}>
          +
        </button>
      </div>
    </div>
  )
}

/** 模板设计器：顶部工具条（返回/名称/插入/删除/撤回/预览/保存）+ A4 画布 + 右侧属性面板（镜像 hip-client 模板编辑页） */
function PrintTemplateDesigner({
  initial,
  onBack,
  onSave,
  showToast,
}: {
  initial: PrintTemplate
  onBack: () => void
  onSave: (next: PrintTemplate) => void
  showToast: (text: string) => void
}) {
  const [name, setName] = useState(initial.name)
  const [items, setItems] = useState<PrintItem[]>(initial.items)
  const [padding, setPadding] = useState<PagePadding>(initial.padding)
  const [selectedId, setSelectedId] = useState<string | null>(initial.items[0]?.id ?? null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [insertOpen, setInsertOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const logoTargetRef = useRef<string | null>(null)

  // 撤回栈：连续输入（文字 / 步进数值）600ms 内合并为一步（与 hip-client 一致）；
  // 结构操作（插入 / 删除 / 增删列 / 切内容模式 / 对齐 / 加粗 / 换图）force 记独立一步，保证每次撤回都可见。
  const latestRef = useRef({ items, padding })
  latestRef.current = { items, padding }
  const historyRef = useRef<{ items: PrintItem[]; padding: PagePadding }[]>([])
  const lastRecordRef = useRef(0)
  const [undoCount, setUndoCount] = useState(0)
  const recordHistory = (force = false) => {
    const now = Date.now()
    if (force || now - lastRecordRef.current > 600) {
      historyRef.current = [...historyRef.current.slice(-49), latestRef.current]
      setUndoCount(historyRef.current.length)
      lastRecordRef.current = force ? 0 : now
    } else {
      lastRecordRef.current = now
    }
  }
  const changeItems = (next: PrintItem[], force = false) => {
    recordHistory(force)
    setItems(next)
  }
  const changePadding = (next: PagePadding) => {
    recordHistory()
    setPadding(next)
  }
  const undo = () => {
    const prev = historyRef.current.pop()
    if (!prev) return
    setUndoCount(historyRef.current.length)
    lastRecordRef.current = 0
    setItems(prev.items)
    setPadding(prev.padding)
    setSelectedId((id) => (id && prev.items.some((it) => it.id === id) ? id : null))
  }

  const selected = items.find((it) => it.id === selectedId) ?? null
  const update = (id: string, patch: Partial<PrintItem>, force = false) => {
    changeItems(items.map((it) => (it.id === id ? ({ ...it, ...patch } as PrintItem) : it)), force)
  }
  const remove = (id: string) => {
    changeItems(items.filter((it) => it.id !== id), true)
    if (selectedId === id) setSelectedId(null)
  }

  // 新元素：默认 y=0, x=0, w=100，追加到数组末尾（浮在最上并选中），命名「类型 序号」
  const insert = (kind: ItemKind) => {
    const label = `${ITEM_KIND_LABELS[kind]} ${items.filter((it) => it.kind === kind).length + 1}`
    const base: PrintItem =
      kind === 'text'
        ? { kind: 'text', id: newItemId(), name: label, x: 0, y: 0, w: 100, h: 10, valign: 'top', padTop: 0, padRight: 0, padBottom: 0, padLeft: 0, mode: 'text', text: '', fontSize: 12, bold: false, align: 'left' }
        : kind === 'grid'
          ? { kind: 'grid', id: newItemId(), name: label, x: 0, y: 0, w: 100, h: 8, fontSize: 12, columns: [defaultCell()] }
          : kind === 'logo'
            ? { kind: 'logo', id: newItemId(), name: label, x: 0, y: 0, w: 30, h: 0, src: '' }
            : { kind: 'rule', id: newItemId(), name: label, x: 0, y: 0, w: 100 }
    changeItems([...items, base], true)
    setSelectedId(base.id)
    setInsertOpen(false)
  }

  const pickLogo = (id: string) => {
    logoTargetRef.current = id
    fileRef.current?.click()
  }

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      showToast('请填写模板名称')
      return
    }
    onSave({ ...initial, name: trimmed, items, padding, updated: '2026-12-19 10:42' })
  }

  const displayVars = keyDisplayVariables()
  const boundKey = selected?.kind === 'text' ? (SINGLE_VARIABLE.exec(selected.text.trim())?.[1] ?? 'findings') : ''

  return (
    <>
      <div className="pacs-pt-bar">
        <button type="button" className="hip-btn ghost" onClick={onBack}>
          <IconArrowLeft size={14} />
          返回
        </button>
        <input
          className="hip-input pacs-pt-name"
          aria-label="模板名称"
          placeholder="模板名称"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="pacs-pt-insert">
          <button type="button" className="hip-btn ghost" aria-haspopup="menu" aria-expanded={insertOpen} onClick={() => setInsertOpen((v) => !v)}>
            <IconPlus size={14} />
            插入
          </button>
          {insertOpen && (
            <>
              <div className="pacs-pt-backdrop" onClick={() => setInsertOpen(false)} />
              <div className="pacs-pt-menu" role="menu">
                {(Object.keys(ITEM_KIND_LABELS) as ItemKind[]).map((k) => (
                  <button key={k} type="button" role="menuitem" onClick={() => insert(k)}>
                    {ITEM_KIND_LABELS[k]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <button type="button" className="hip-btn ghost" disabled={!selected} onClick={() => selected && remove(selected.id)}>
          <IconTrash size={14} />
          删除
        </button>
        <button type="button" className="hip-btn ghost" disabled={undoCount === 0} onClick={undo}>
          <IconArrowBackUp size={14} />
          撤回
        </button>
        <span className="hip-toolbar-spacer" />
        <button type="button" className="hip-btn ghost" onClick={() => setPreviewOpen(true)}>
          <IconEye size={14} />
          预览
        </button>
        <button type="button" className="hip-btn" onClick={handleSave}>
          <IconDeviceFloppy size={14} />
          保存
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            const target = logoTargetRef.current
            e.target.value = ''
            if (!file || !target) return
            if (file.size > 300 * 1024) {
              showToast('图片过大（限 300KB 以内，演示用 data URL 存储）')
              return
            }
            const reader = new FileReader()
            reader.onload = () => update(target, { src: String(reader.result ?? '') }, true)
            reader.readAsDataURL(file)
          }}
        />
      </div>
      <div className="pacs-pt-designer">
        <div className="pacs-pt-canvas">
          <PrintPaperFit
            items={items}
            padding={padding}
            variables={displayVars}
            selectedId={selectedId}
            onSelect={setSelectedId}
            guide
          />
        </div>
        <aside className="pacs-pt-inspector">
          {!selected && (
            <>
              <p className="pacs-pt-insp-title">页面设置</p>
              <div className="pacs-pt-nums">
                <NumStepper label="边距 上" value={padding.top} max={60} onChange={(v) => changePadding({ ...padding, top: v })} />
                <NumStepper label="边距 右" value={padding.right} max={60} onChange={(v) => changePadding({ ...padding, right: v })} />
                <NumStepper label="边距 下" value={padding.bottom} max={60} onChange={(v) => changePadding({ ...padding, bottom: v })} />
                <NumStepper label="边距 左" value={padding.left} max={60} onChange={(v) => changePadding({ ...padding, left: v })} />
              </div>
              <p className="pacs-pt-tip">
                页边距是打印安全区：元素坐标相对边距内缘，预览与打印一致。打印对话框中「边距」请选择「无」，否则打印机会再叠加自己的边距。
              </p>
              <p className="pacs-pt-tip">点画布上的元素可编辑它的位置、大小与内容；点画布空白处回到页面设置。</p>
            </>
          )}
          {selected && selected.kind === 'text' && (
            <>
              <p className="pacs-pt-insp-title">文字元素</p>
              <p className="pacs-pt-sub">组件名</p>
              <input
                className="hip-input"
                aria-label="组件名"
                value={selected.name}
                onChange={(e) => update(selected.id, { name: e.target.value })}
              />
              <div className="pacs-pt-nums">
                <NumStepper label="位置 X(%)" value={selected.x} max={100} onChange={(v) => update(selected.id, { x: v })} />
                <NumStepper label="位置 Y(mm)" value={selected.y} max={280} onChange={(v) => update(selected.id, { y: v })} />
                <NumStepper label="宽度(%)" value={selected.w} min={5} max={100} onChange={(v) => update(selected.id, { w: v })} />
                <NumStepper label="高度(mm)" value={selected.h} min={2} max={280} onChange={(v) => update(selected.id, { h: v })} />
              </div>
              <p className="pacs-pt-sub">内边距(mm)</p>
              <div className="pacs-pt-nums">
                <NumStepper label="上" value={selected.padTop} max={40} onChange={(v) => update(selected.id, { padTop: v })} />
                <NumStepper label="右" value={selected.padRight} max={40} onChange={(v) => update(selected.id, { padRight: v })} />
                <NumStepper label="下" value={selected.padBottom} max={40} onChange={(v) => update(selected.id, { padBottom: v })} />
                <NumStepper label="左" value={selected.padLeft} max={40} onChange={(v) => update(selected.id, { padLeft: v })} />
              </div>
              <p className="pacs-pt-sub">内容（纯文本或映射变量，二选一）</p>
              <div className="hip-seg full" role="group" aria-label="内容类型">
                <button
                  type="button"
                  className={selected.mode === 'text' ? 'is-on' : ''}
                  onClick={() => update(selected.id, { mode: 'text' }, true)}
                >
                  纯文本
                </button>
                <button
                  type="button"
                  className={selected.mode === 'variable' ? 'is-on' : ''}
                  onClick={() => {
                    // 切到变量：内容若是单个 {{key}} 沿用，否则默认 {{findings}}；切回纯文本只改 mode 保留 text
                    const m = SINGLE_VARIABLE.exec(selected.text.trim())
                    update(selected.id, { mode: 'variable', text: m ? selected.text.trim() : '{{findings}}' }, true)
                  }}
                >
                  变量映射
                </button>
              </div>
              {selected.mode === 'variable' ? (
                <select
                  className="hip-input"
                  aria-label="映射变量"
                  value={boundKey}
                  onChange={(e) => update(selected.id, { text: `{{${e.target.value}}}` })}
                >
                  {REPORT_VARIABLES.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}（{f.key}）
                    </option>
                  ))}
                </select>
              ) : (
                <textarea
                  className="hip-tarea pacs-pt-textarea"
                  rows={3}
                  aria-label="纯文本内容"
                  placeholder="纯文本；也可内嵌 {{变量名}} 与文字混排"
                  value={selected.text}
                  onChange={(e) => update(selected.id, { text: e.target.value })}
                />
              )}
              <div className="pacs-pt-row">
                <NumStepper label="字号(pt)" value={selected.fontSize} min={6} max={40} onChange={(v) => update(selected.id, { fontSize: v })} />
                <button
                  type="button"
                  className={`hip-btn ghost pacs-pt-bold${selected.bold ? ' is-on' : ''}`}
                  aria-pressed={selected.bold}
                  onClick={() => update(selected.id, { bold: !selected.bold }, true)}
                >
                  <b>B</b> 加粗
                </button>
              </div>
              <p className="pacs-pt-sub">水平对齐</p>
              <div className="hip-seg full" role="group" aria-label="水平对齐">
                {(['left', 'center', 'right'] as TextAlign[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    className={selected.align === a ? 'is-on' : ''}
                    onClick={() => update(selected.id, { align: a }, true)}
                  >
                    {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
                  </button>
                ))}
              </div>
              <p className="pacs-pt-sub">垂直对齐（内容不足高度时）</p>
              <div className="hip-seg full" role="group" aria-label="垂直对齐">
                {(['top', 'middle', 'bottom'] as VAlign[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={selected.valign === v ? 'is-on' : ''}
                    onClick={() => update(selected.id, { valign: v }, true)}
                  >
                    {v === 'top' ? '上' : v === 'middle' ? '中' : '下'}
                  </button>
                ))}
              </div>
            </>
          )}
          {selected && selected.kind === 'grid' && (
            <>
              <p className="pacs-pt-insp-title">信息行（网格）</p>
              <p className="pacs-pt-sub">组件名</p>
              <input
                className="hip-input"
                aria-label="组件名"
                value={selected.name}
                onChange={(e) => update(selected.id, { name: e.target.value })}
              />
              <div className="pacs-pt-nums">
                <NumStepper label="位置 X(%)" value={selected.x} max={100} onChange={(v) => update(selected.id, { x: v })} />
                <NumStepper label="位置 Y(mm)" value={selected.y} max={280} onChange={(v) => update(selected.id, { y: v })} />
                <NumStepper label="宽度(%)" value={selected.w} min={5} max={100} onChange={(v) => update(selected.id, { w: v })} />
                <NumStepper label="高度(mm)" value={selected.h} min={2} max={280} onChange={(v) => update(selected.id, { h: v })} />
                <NumStepper label="字号(pt)" value={selected.fontSize} min={6} max={40} onChange={(v) => update(selected.id, { fontSize: v })} />
              </div>
              <p className="pacs-pt-sub">列（标题：字面量；信息：绑定的变量；跨列：占几格）</p>
              <div className="pacs-pt-cols">
                <div className="pacs-pt-cols-head">
                  <span>标题</span>
                  <span>信息（绑定变量）</span>
                  <span>跨列</span>
                  <i />
                </div>
                {selected.columns.map((col, i) => (
                  <div key={i} className="pacs-pt-colrow">
                    <input
                      className="hip-input"
                      aria-label={`第 ${i + 1} 列标题`}
                      placeholder="留空取中文名"
                      value={col.title}
                      onChange={(e) =>
                        update(selected.id, { columns: selected.columns.map((c, idx) => (idx === i ? { ...c, title: e.target.value } : c)) })
                      }
                    />
                    <select
                      className="hip-input"
                      aria-label={`第 ${i + 1} 列信息变量`}
                      value={col.key}
                      onChange={(e) => {
                        const nextKey = e.target.value
                        // 标题为空或仍等于旧 key 的中文名时跟随新变量中文名；手动改过的标题保持不动
                        update(selected.id, {
                          columns: selected.columns.map((c, idx) =>
                            idx === i
                              ? { ...c, key: nextKey, title: c.title === '' || c.title === variableLabel(c.key) ? variableLabel(nextKey) : c.title }
                              : c,
                          ),
                        })
                      }}
                    >
                      {REPORT_VARIABLES.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label}（{f.key}）
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      className="hip-input"
                      aria-label={`第 ${i + 1} 列跨列数`}
                      min={1}
                      max={12}
                      value={col.span}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(12, Math.round(Number(e.target.value) || 1)))
                        update(selected.id, { columns: selected.columns.map((c, idx) => (idx === i ? { ...c, span: v } : c)) })
                      }}
                    />
                    <button
                      type="button"
                      className="pacs-pt-coldel"
                      aria-label={`删除第 ${i + 1} 列`}
                      onClick={() => update(selected.id, { columns: selected.columns.filter((_, idx) => idx !== i) }, true)}
                    >
                      <IconX size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="hip-linkbtn"
                onClick={() => update(selected.id, { columns: [...selected.columns, defaultCell()] }, true)}
              >
                <IconPlus size={12} />
                添加一列
              </button>
            </>
          )}
          {selected && selected.kind === 'logo' && (
            <>
              <p className="pacs-pt-insp-title">图片（Logo）</p>
              <p className="pacs-pt-sub">组件名</p>
              <input
                className="hip-input"
                aria-label="组件名"
                value={selected.name}
                onChange={(e) => update(selected.id, { name: e.target.value })}
              />
              <div className="pacs-pt-nums">
                <NumStepper label="位置 X(%)" value={selected.x} max={100} onChange={(v) => update(selected.id, { x: v })} />
                <NumStepper label="位置 Y(mm)" value={selected.y} max={280} onChange={(v) => update(selected.id, { y: v })} />
                <NumStepper label="宽度(mm)" value={selected.w} min={4} max={200} onChange={(v) => update(selected.id, { w: v })} />
                <NumStepper label="高度(mm)" value={selected.h} max={200} onChange={(v) => update(selected.id, { h: v })} />
              </div>
              <button type="button" className="hip-btn ghost" onClick={() => pickLogo(selected.id)}>
                <IconPhoto size={14} />
                {selected.src ? '更换图片' : '上传图片'}
              </button>
              <p className="pacs-pt-tip">高度填 0 = 按原图比例随宽度缩放；填具体毫米则拉伸到该高度。图片以 data URL 保存，限 300KB 内。</p>
            </>
          )}
          {selected && selected.kind === 'rule' && (
            <>
              <p className="pacs-pt-insp-title">分隔线（装饰）</p>
              <p className="pacs-pt-sub">组件名</p>
              <input
                className="hip-input"
                aria-label="组件名"
                value={selected.name}
                onChange={(e) => update(selected.id, { name: e.target.value })}
              />
              <div className="pacs-pt-nums">
                <NumStepper label="位置 X(%)" value={selected.x} max={100} onChange={(v) => update(selected.id, { x: v })} />
                <NumStepper label="位置 Y(mm)" value={selected.y} max={280} onChange={(v) => update(selected.id, { y: v })} />
                <NumStepper label="宽度(%)" value={selected.w} min={5} max={100} onChange={(v) => update(selected.id, { w: v })} />
              </div>
              <p className="pacs-pt-tip">分隔线固定为 1px 黑实线。</p>
            </>
          )}
        </aside>
      </div>

      {previewOpen && (
        <HipModal title={`打印预览 · ${name.trim() || '未命名模板'}`} onClose={() => setPreviewOpen(false)} width={560}>
          <div className="pacs-pt-modal">
            <PrintPaperFit items={items} padding={padding} variables={displayVars} />
          </div>
          <p className="pacs-pt-note">预览即打印编译结果：变量处显示 key，打印时替换为真实报告数据。</p>
        </HipModal>
      )}
    </>
  )
}

// ---------- DICOM 阅片器（黑色画布 + 工具栏 + 序列缩略图 + AI 辅助） ----------

type ViewTool = '调窗' | '缩放' | '平移' | '测量' | '角度' | '范围'
type RouteKey = 'pure' | 'disease' | 'location' | 'precise'

const VIEW_TOOLS: { key: ViewTool; icon: ReactNode; title: string }[] = [
  { key: '调窗', icon: <IconContrast size={16} />, title: '调窗' },
  { key: '缩放', icon: <IconZoomIn size={16} />, title: '缩放' },
  { key: '平移', icon: <IconArrowsMove size={16} />, title: '平移' },
  { key: '测量', icon: <IconRulerMeasure size={16} />, title: '测量（点两下）' },
  { key: '角度', icon: <IconAngle size={16} />, title: '角度（三点点出顶点和两条边）' },
  { key: '范围', icon: <IconSquareDashed size={16} />, title: '范围' },
]

const SIMILAR_ROUTES: { key: RouteKey; label: string }[] = [
  { key: 'pure', label: '图像' },
  { key: 'disease', label: '疾病' },
  { key: 'location', label: '位置' },
  { key: 'precise', label: '精准' },
]

interface MockLesion {
  id: number
  no: number
  location: string
  diagnoses: string[]
  suspicion: string
  frame: number
  /** 病灶框（512 坐标系，相对影像左上角） */
  box: { x: number; y: number; w: number; h: number }
  similar: Record<RouteKey, { title: string; date: string; score: string }[]>
}

interface AiResult {
  findings: string
  impression: string
  lesions: MockLesion[]
}

const SIM_DATES = ['2026-11-08', '2026-10-21', '2026-09-14']

/** 四路相似检索（图像 / 疾病 / 位置 / 精准）的紧凑构造：每路 3 条，分数依次递减 */
function mkSimilar(
  pure: [string, string, string],
  disease: [string, string, string],
  location: [string, string, string],
  precise: [string, string, string],
): Record<RouteKey, { title: string; date: string; score: string }[]> {
  const pack = (titles: [string, string, string], base: number) =>
    titles.map((title, i) => ({ title, date: SIM_DATES[i], score: (base - i * 0.05).toFixed(2) }))
  return { pure: pack(pure, 0.93), disease: pack(disease, 0.9), location: pack(location, 0.95), precise: pack(precise, 0.91) }
}

const AI_CHEST: AiResult = {
  findings:
    '两肺纹理增多、增粗，右下肺野可见散在斑片状密度增高影，边界模糊；心影大小形态未见明确异常，双侧肋膈角锐利。',
  impression: '右下肺斑片影，考虑感染性病变（肺炎）可能，请结合临床。',
  lesions: [
    {
      id: 1, no: 1, location: '右下肺野', diagnoses: ['肺炎', '局灶性浸润'], suspicion: '中', frame: 1,
      box: { x: 296, y: 262, w: 92, h: 82 },
      similar: {
        pure: [
          { title: '右下肺斑片状模糊影', date: '2026-11-08', score: '0.93' },
          { title: '右肺下叶炎性病变', date: '2026-10-21', score: '0.88' },
          { title: '右下肺炎症（复查）', date: '2026-09-14', score: '0.84' },
        ],
        disease: [
          { title: '社区获得性肺炎', date: '2026-11-08', score: '0.91' },
          { title: '右下肺炎性浸润', date: '2026-10-21', score: '0.86' },
          { title: '支气管肺炎', date: '2026-08-30', score: '0.79' },
        ],
        location: [
          { title: '右肺下叶斑片影', date: '2026-11-08', score: '0.95' },
          { title: '右下肺野密度增高影', date: '2026-09-02', score: '0.87' },
          { title: '右侧肋膈角旁浸润', date: '2026-07-19', score: '0.80' },
        ],
        precise: [
          { title: '右下肺斑片影 · 感染', date: '2026-11-08', score: '0.92' },
          { title: '右下肺渗出性病变', date: '2026-10-21', score: '0.85' },
          { title: '右下肺炎性病灶', date: '2026-08-30', score: '0.78' },
        ],
      },
    },
    {
      id: 2, no: 2, location: '左肺门旁', diagnoses: ['支气管炎'], suspicion: '低', frame: 0,
      box: { x: 140, y: 178, w: 74, h: 70 },
      similar: {
        pure: [
          { title: '左肺门旁纹理增粗', date: '2026-12-01', score: '0.84' },
          { title: '两肺纹理增多', date: '2026-11-12', score: '0.79' },
          { title: '支气管炎表现', date: '2026-10-09', score: '0.75' },
        ],
        disease: [
          { title: '急性支气管炎', date: '2026-12-01', score: '0.86' },
          { title: '慢性支气管炎', date: '2026-11-12', score: '0.81' },
          { title: '支气管炎（复查）', date: '2026-10-09', score: '0.72' },
        ],
        location: [
          { title: '左肺门旁密度稍高', date: '2026-12-01', score: '0.83' },
          { title: '左肺上叶纹理增粗', date: '2026-11-12', score: '0.77' },
          { title: '左肺门影稍浓', date: '2026-09-25', score: '0.70' },
        ],
        precise: [
          { title: '左肺门旁支气管炎', date: '2026-12-01', score: '0.85' },
          { title: '支气管炎 · 纹理增粗', date: '2026-11-12', score: '0.78' },
          { title: '左肺门旁轻度炎变', date: '2026-09-25', score: '0.71' },
        ],
      },
    },
  ],
}

// 各检查部位各有一套 AI 演示结果（病灶框坐标与对应示意片的 512 坐标系一致）
const AI_BY_KIND: Record<XrayKind, AiResult> = {
  chest: AI_CHEST,
  spine: {
    findings:
      '腰椎生理曲度变直，L4/5 椎间隙稍变窄，L4、L5 椎体边缘可见轻度唇样骨质增生；各椎体形态及骨密度未见明显异常，未见明确骨折征象；椎旁软组织未见明显异常。',
    impression: '腰椎退行性变，L4/5 椎间隙稍窄，建议结合临床，必要时行腰椎 MRI 进一步检查。',
    lesions: [
      {
        id: 11, no: 1, location: 'L4/5 椎间隙', diagnoses: ['椎间盘退行性变'], suspicion: '中', frame: 0,
        box: { x: 176, y: 338, w: 160, h: 52 },
        similar: mkSimilar(
          ['L4/5 椎间隙变窄', '腰椎间盘退行性变', 'L5/S1 椎间隙变窄'],
          ['腰椎间盘突出', '腰椎退行性变', '腰椎管狭窄'],
          ['L4/5 椎间隙狭窄', 'L4/5 终板改变', 'L4/5 椎间盘真空征'],
          ['L4/5 椎间隙变窄 · 退变', 'L4/5 椎间盘退行性变', 'L4/5 椎间隙狭窄（复查）'],
        ),
      },
      {
        id: 12, no: 2, location: 'L4 椎体右侧缘', diagnoses: ['骨质增生'], suspicion: '低', frame: 1,
        box: { x: 296, y: 298, w: 58, h: 56 },
        similar: mkSimilar(
          ['L4 椎体边缘骨质增生', '腰椎骨质增生', '椎体缘唇样增生'],
          ['腰椎骨关节炎', '腰椎退行性骨关节病', '骨质增生（腰椎）'],
          ['L4 椎体缘唇样增生', '腰椎椎体缘骨质增生', '椎体终板硬化'],
          ['L4 椎体缘骨质增生', '腰椎退行性变 · 骨赘', 'L4 骨赘形成'],
        ),
      },
    ],
  },
  knee: {
    findings:
      '右膝关节构成骨骨端边缘稍变尖，内侧关节间隙稍变窄，髁间嵴稍变尖；骨质未见明确破坏或骨折征象；髌上囊及周围软组织未见明显肿胀。',
    impression: '右膝关节退行性改变（内侧关节间隙稍窄、骨端边缘变尖），请结合临床。',
    lesions: [
      {
        id: 21, no: 1, location: '右膝内侧关节间隙', diagnoses: ['骨关节炎'], suspicion: '中', frame: 0,
        box: { x: 170, y: 318, w: 96, h: 56 },
        similar: mkSimilar(
          ['右膝内侧间隙变窄', '膝关节骨关节炎', '右膝退行性变'],
          ['膝骨关节炎', '膝关节退行性骨关节病', '右膝骨关节炎（复查）'],
          ['右膝内侧间室狭窄', '股胫关节内侧间隙变窄', '右膝髁间嵴变尖'],
          ['右膝骨关节炎 · 内侧间隙窄', '右膝退行性变 · 骨赘', '右膝内侧间隙狭窄'],
        ),
      },
      {
        id: 22, no: 2, location: '髁间嵴', diagnoses: ['退行性变'], suspicion: '低', frame: 1,
        box: { x: 224, y: 320, w: 64, h: 48 },
        similar: mkSimilar(
          ['髁间嵴变尖', '胫骨髁间隆起增生', '膝关节退行性变'],
          ['膝关节骨关节炎', '髌股关节退行性变', '膝关节退行性改变'],
          ['胫骨髁间嵴', '股骨髁间窝', '胫骨平台髁间隆起'],
          ['髁间嵴变尖 · 退行性变', '胫骨髁间隆起骨质增生', '膝关节退行性变（早期）'],
        ),
      },
    ],
  },
  abdomen: {
    findings:
      '腹部立位片：双侧膈下未见明确游离气体影；中上腹可见散在肠管积气影，未见明确肠管扩张及气液平面；可见范围内未见明确阳性结石影；腰椎骨质未见明显异常。',
    impression: '腹部立位片未见明确急腹症征象；中上腹小肠积气，请结合临床。',
    lesions: [
      {
        id: 31, no: 1, location: '中上腹', diagnoses: ['肠腔积气'], suspicion: '低', frame: 0,
        box: { x: 194, y: 224, w: 132, h: 86 },
        similar: mkSimilar(
          ['中上腹肠管积气', '腹部立位片 · 肠腔积气', '胃肠道积气'],
          ['功能性消化不良', '急性胃肠炎', '肠胀气'],
          ['中上腹小肠区', '脐周肠管', '左上腹胃泡与空肠'],
          ['中上腹肠管积气 · 未见梗阻', '腹部立位片 · 肠气增多', '小肠积气（复查）'],
        ),
      },
    ],
  },
  ankle: {
    findings:
      '左踝关节构成骨骨质结构完整，胫距关节间隙清晰，骨皮质连续，未见明确骨折线影；外踝周围软组织稍肿胀。',
    impression: '左踝关节未见明确骨折征象，外踝周围软组织稍肿胀，建议必要时复查。',
    lesions: [
      {
        id: 41, no: 1, location: '外踝尖端', diagnoses: ['撕脱骨折？'], suspicion: '低', frame: 0,
        box: { x: 292, y: 296, w: 72, h: 62 },
        similar: mkSimilar(
          ['外踝尖端骨质稍毛糙', '左踝扭伤后复查', '外踝撕脱骨折（可疑）'],
          ['踝关节扭伤', '外踝撕脱骨折', '踝关节软组织损伤'],
          ['外踝尖端', '腓骨远端', '距腓前韧带附着处'],
          ['外踝尖端撕脱骨折？', '外踝小骨片（可疑）', '左外踝骨皮质稍毛糙'],
        ),
      },
      {
        id: 42, no: 2, location: '外踝周围软组织', diagnoses: ['软组织肿胀'], suspicion: '低', frame: 1,
        box: { x: 300, y: 330, w: 72, h: 72 },
        similar: mkSimilar(
          ['外踝周围软组织肿胀', '踝关节周围软组织肿胀', '左踝软组织肿胀'],
          ['踝关节扭伤', '踝部软组织挫伤', '踝关节韧带损伤'],
          ['外踝周围', '踝关节外侧', '腓骨外踝旁'],
          ['左踝扭伤 · 软组织肿胀', '外踝肿胀（复查）', '左踝软组织稍肿胀'],
        ),
      },
    ],
  },
}

interface Annotation {
  type: 'measure' | 'angle' | 'range'
  pts: [number, number][]
}

function dist(a: [number, number], b: [number, number]) {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

function PacsViewer({
  report,
  initialFrame,
  onExit,
}: {
  report: PacsReport
  initialFrame: number
  onExit: () => void
}) {
  const [toast, showToast] = useHipToast()
  const frames = useMemo(() => Array.from({ length: Math.max(1, report.files) }, (_, i) => i), [report.files])
  // 影像类型与 AI 演示结果随检查部位变化（腰椎 / 膝关节 / 腹部 / 踝关节 / 胸部）
  const kind = xrayKindOf(report.bodyPart)
  const ai = AI_BY_KIND[kind]
  const lesions = useMemo(() => {
    // 单张影像的检查（如胸部正位单张）：所有病灶都落在唯一一张片上
    if (report.files <= 1) return ai.lesions.map((l) => ({ ...l, frame: 0 }))
    return ai.lesions.filter((l) => l.frame < report.files)
  }, [ai, report.files])
  const [idx, setIdx] = useState(Math.min(initialFrame, frames.length - 1))
  const [marked, setMarked] = useState<number | null>(initialFrame)
  const [tool, setTool] = useState<ViewTool>('调窗')
  const [invert, setInvert] = useState(false)
  const [flip, setFlip] = useState(false)
  const [rotate, setRotate] = useState(0)
  const [showInfo, setShowInfo] = useState(true)
  const [anns, setAnns] = useState<Annotation[]>([])
  const [pending, setPending] = useState<[number, number][]>([])

  // AI 辅助（与真实端 use-ai-analysis 同流程：选片 → 分析中 → 所见 / 病灶 / 相似病例）
  const [aiOpen, setAiOpen] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiDone, setAiDone] = useState(false)
  const [aiSelected, setAiSelected] = useState<string[]>([])
  const [lesionId, setLesionId] = useState<number>(lesions[0].id)
  const [route, setRoute] = useState<RouteKey>('pure')
  const [evals, setEvals] = useState<Record<number, 'trusted' | 'rejected' | undefined>>({})
  const [adopted, setAdopted] = useState(false)
  const [roiOn, setRoiOn] = useState(true)
  const [refTitle, setRefTitle] = useState<string | null>(null)
  const aiTimer = useRef<number | null>(null)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const selecting = aiOpen && !aiDone && !aiBusy
  const activeLesion = lesions.find((l) => l.id === lesionId) ?? lesions[0]
  const roiVisible = aiDone && roiOn && activeLesion.frame === idx

  const changeTool = (next: ViewTool) => {
    setTool(next)
    setPending([])
  }

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!(tool === '测量' || tool === '角度' || tool === '范围')) return
    // 以影像方块（.pacs-img）为准换算 512 坐标系，避免窗格留白影响标注位置
    const el = stageRef.current?.querySelector<HTMLElement>('.pacs-img')
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pt: [number, number] = [
      Math.round(((e.clientX - rect.left) / rect.width) * 512),
      Math.round(((e.clientY - rect.top) / rect.height) * 512),
    ]
    const next = [...pending, pt]
    const need = tool === '角度' ? 3 : 2
    if (next.length >= need) {
      const type = tool === '测量' ? 'measure' : tool === '角度' ? 'angle' : 'range'
      setAnns((prev) => [...prev, { type, pts: next }])
      setPending([])
    } else {
      setPending(next)
    }
  }

  const startAi = () => {
    if (aiSelected.length === 0 || aiBusy) return
    setAiBusy(true)
    aiTimer.current = window.setTimeout(() => {
      setAiBusy(false)
      setAiDone(true)
      setLesionId(lesions[0].id)
      setIdx(lesions[0].frame)
      setMarked(lesions[0].frame)
      setPending([])
      showToast(`AI 分析完成：检出 ${lesions.length} 处可疑病灶（演示结果，仅供参考）。`)
    }, 1500)
  }

  const handleToggleAi = () => {
    if (aiBusy) return
    if (!aiOpen) {
      setAiOpen(true)
      return
    }
    setAiOpen(false)
    setAiSelected([])
  }

  const handleThumb = (i: number) => {
    const key = String(i)
    if (selecting) {
      setAiSelected((prev) => {
        if (prev.includes(key)) return prev.filter((k) => k !== key)
        if (prev.length >= 4) {
          showToast('最多勾选 4 张影像送 AI 分析')
          return prev
        }
        return [...prev, key]
      })
      return
    }
    setIdx(i)
    setMarked(i)
    setPending([])
  }

  const resetView = () => {
    setInvert(false)
    setFlip(false)
    setRotate(0)
    setAnns([])
    setPending([])
    setTool('调窗')
  }

  const clearAnns = () => {
    if (anns.length === 0) {
      showToast('当前没有测量标注')
      return
    }
    showToast(`已清除 ${anns.length} 处测量`)
    setAnns([])
    setPending([])
  }

  return (
    <div className="pacs-viewer">
      <div className="pacs-vbar">
        <button type="button" className="pacs-vback" onClick={onExit} title="退出阅片，返回报告">
          <IconArrowLeft size={15} />
          退出阅片
        </button>
        <span className="pacs-vdiv" />
        {VIEW_TOOLS.slice(0, 3).map((t) => (
          <button key={t.key} type="button" title={t.title} aria-label={t.title} aria-pressed={tool === t.key} className={`pacs-vtool${tool === t.key ? ' is-on' : ''}`} onClick={() => changeTool(t.key)}>
            {t.icon}
          </button>
        ))}
        <span className="pacs-vdiv" />
        {VIEW_TOOLS.slice(3).map((t) => (
          <button key={t.key} type="button" title={t.title} aria-label={t.title} aria-pressed={tool === t.key} className={`pacs-vtool${tool === t.key ? ' is-on' : ''}`} onClick={() => changeTool(t.key)}>
            {t.icon}
          </button>
        ))}
        <button type="button" title="清除测量" aria-label="清除测量" className="pacs-vtool" onClick={clearAnns}>
          <IconTrash size={16} />
        </button>
        <span className="pacs-vdiv" />
        <button type="button" title="旋转 90°" aria-label="旋转 90°" className="pacs-vtool" onClick={() => setRotate((r) => (r + 90) % 360)}>
          <IconRotateClockwise size={16} />
        </button>
        <button type="button" title="反色" aria-label="反色" aria-pressed={invert} className={`pacs-vtool${invert ? ' is-on' : ''}`} onClick={() => setInvert((v) => !v)}>
          <IconContrast size={16} />
        </button>
        <button type="button" title="左右翻转" aria-label="左右翻转" aria-pressed={flip} className={`pacs-vtool${flip ? ' is-on' : ''}`} onClick={() => setFlip((v) => !v)}>
          <IconFlipHorizontal size={16} />
        </button>
        <button type="button" title="患者信息：点击显示 / 隐藏" aria-label="患者信息" aria-pressed={showInfo} className={`pacs-vtool${showInfo ? ' is-on' : ''}`} onClick={() => setShowInfo((v) => !v)}>
          <IconIdBadge2 size={16} />
        </button>
        <button type="button" title="复位" aria-label="复位" className="pacs-vtool" onClick={resetView}>
          <IconRefresh size={16} />
        </button>
        {aiDone && (
          <button type="button" title="AI 病灶框：点击显示 / 隐藏" aria-label="AI 病灶框" aria-pressed={roiOn} className={`pacs-vtool${roiOn ? ' is-on' : ''}`} onClick={() => setRoiOn((v) => !v)}>
            <IconScanEye size={16} />
          </button>
        )}
        <div className="pacs-vbar-right">
          <button type="button" title="导出图片" aria-label="导出图片" className="pacs-vtool" onClick={() => showToast('已导出当前视口 PNG（演示）')}>
            <IconDownload size={16} />
          </button>
          <button type="button" title="导出原始图像（DCM，按检查建立子文件夹）" aria-label="导出原始图像" className="pacs-vtool" onClick={() => showToast(`已导出原始图像：${report.files} 个 DICOM 文件（演示）`)}>
            <IconFileDownload size={16} />
          </button>
          <button type="button" title="AI 辅助：勾选序列图后分析" aria-label="AI 辅助" aria-pressed={aiOpen} disabled={aiBusy} className={`pacs-vtool ai${aiOpen ? ' is-on' : ''}`} onClick={handleToggleAi}>
            {aiBusy ? <IconLoader2 size={16} className="pacs-spin" /> : <IconSparkles size={16} />}
          </button>
        </div>
      </div>

      <div className="pacs-vbody">
        <section className="pacs-vpanes" aria-label="影像窗格">
          <ViewPane
            stageRef={stageRef}
            variant={report.id + idx}
            kind={kind}
            roiLabel={`病灶${activeLesion.no}`}
            invert={invert}
            flip={flip}
            rotate={rotate}
            tool={tool}
            onClick={handleStageClick}
            info={
              showInfo ? (
                <>
                  <p>姓名：{report.patient}　性别：{report.sex}　年龄：{report.age}</p>
                  <p>检查日期：{report.date}　检查部位：{report.bodyPart}</p>
                  <p>序列 {idx + 1}/{frames.length} · 1/1　WW 1800 / WL 900</p>
                </>
              ) : null
            }
            footer={`缩放 100% · 旋转 ${rotate}° · ${invert ? '反色 开' : '反色 关'} · 帧 ${idx + 1}/${frames.length}${tool !== '调窗' ? ` · 工具：${tool}` : ''}`}
            roi={roiVisible ? activeLesion.box : null}
            anns={anns}
            pending={pending}
            isRef={false}
          />
          {refTitle && (
            <div className="pacs-vpane pacs-vpane-ref">
              <ViewPane
                variant={2}
                kind={kind}
                invert={false}
                flip={false}
                rotate={0}
                tool="调窗"
                onClick={() => {}}
                info={
                  showInfo ? (
                    <>
                      <p>参考病例 · {refTitle}</p>
                      <p>对照影像（模拟载入的相似病例）</p>
                    </>
                  ) : null
                }
                footer="参考视口 · 只读"
                roi={null}
                anns={[]}
                pending={[]}
                isRef
              />
              <button type="button" className="pacs-vrefclose" onClick={() => setRefTitle(null)}>关闭对照</button>
            </div>
          )}
        </section>

        <aside className="pacs-vside">
          <div className="pacs-vblock">
            <div className="pacs-vcollapse">▾ 患者序列（{frames.length} 张）</div>
            <div className="pacs-vseries">
              <p className="pacs-vseries-name">{report.patient}</p>
              <p className="pacs-vseries-date">{report.date}</p>
              {frames.map((f, i) => {
                const key = String(i)
                const selected = selecting && aiSelected.includes(key)
                return (
                  <div key={f} className={`pacs-vthumb${i === idx ? ' is-cur' : ''}${i === marked && !selecting ? ' is-mark' : ''}`}>
                    <button type="button" className="pacs-vthumb-img" aria-label={`序列${i + 1}`} title={selecting ? (selected ? '取消勾选' : '点击勾选送 AI 分析') : `跳转到序列${i + 1}`} onClick={() => handleThumb(i)}>
                      <MockXray variant={report.id + i} kind={kind} />
                    </button>
                    <span>序列{i + 1}</span>
                    {selecting && (
                      <i className={`pacs-vcheck${selected ? ' is-on' : ''}`} aria-hidden="true">
                        {selected && <IconCheck size={11} />}
                      </i>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {aiOpen && (
            <div className="pacs-vblock pacs-vai">
              <div className="pacs-vcollapse">▾ AI 所见（仅供参考）</div>
              <div className="pacs-vai-body">
                {aiBusy && (
                  <p className="pacs-vbusy">
                    <IconLoader2 size={13} className="pacs-spin" />
                    正在分析 {aiSelected.length} 张影像（VLM 识别约需十几秒）…
                  </p>
                )}
                {!aiBusy && !aiDone && (
                  <>
                    <p className="pacs-vaccent">点击上方序列图即勾选（再点一次取消，最多 4 张），勾选顺序即送检顺序。</p>
                    <p className="pacs-vdim">阅片模型由服务端统一配置。</p>
                    <button type="button" className="pacs-vaibtn" disabled={aiSelected.length === 0} onClick={startAi}>
                      开始 AI 分析（{aiSelected.length}/4）
                    </button>
                  </>
                )}
                {aiDone && (
                  <>
                    <p>{ai.findings}</p>
                    <p><span className="pacs-vdim">印象：</span>{ai.impression}</p>
                    <div>
                      <p className="pacs-vlabel">病灶（采信后才进相似检索底座）</p>
                      <ul className="pacs-vlesions">
                        {lesions.map((l) => {
                          const ev = evals[l.id]
                          return (
                            <li
                              key={l.id}
                              className={l.id === lesionId ? 'is-on' : ''}
                              onClick={() => { setLesionId(l.id); setIdx(l.frame) }}
                            >
                              <div className="pacs-vlesion-top">
                                <span>
                                  病灶{l.no} · 序列{l.frame + 1}：{l.location} · {l.diagnoses.join('/')} · 可疑度 {l.suspicion}
                                  {ev ? ` · ${ev === 'trusted' ? '已采信' : '已否定'}` : ''}
                                </span>
                                <button type="button" className="pacs-vlink" onClick={(e) => { e.stopPropagation(); setIdx(l.frame) }}>定位</button>
                              </div>
                              <div className="pacs-veval">
                                <button type="button" className={`pacs-vmini${ev === 'trusted' ? ' is-on' : ''}`} onClick={(e) => { e.stopPropagation(); setEvals((prev) => ({ ...prev, [l.id]: ev === 'trusted' ? undefined : 'trusted' })) }}>采信</button>
                                <button type="button" className={`pacs-vmini${ev === 'rejected' ? ' is-on' : ''}`} onClick={(e) => { e.stopPropagation(); setEvals((prev) => ({ ...prev, [l.id]: ev === 'rejected' ? undefined : 'rejected' })) }}>否定</button>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                    <div>
                      <p className="pacs-vlabel">相似病例（Top3）</p>
                      <div className="pacs-vroutes" role="group" aria-label="相似检索路径">
                        {SIMILAR_ROUTES.map((r) => (
                          <button key={r.key} type="button" className={route === r.key ? 'is-on' : ''} onClick={() => setRoute(r.key)}>{r.label}</button>
                        ))}
                      </div>
                      <ul className="pacs-vsimilar">
                        {activeLesion.similar[route].map((s) => (
                          <li key={s.title}>
                            <div>
                              <strong>{s.title}</strong>
                              <i>{s.date} · 相似度 {s.score}</i>
                            </div>
                            <button
                              type="button"
                              className="pacs-vlink"
                              onClick={() => {
                                setRefTitle(s.title)
                                showToast(`已载入相似病例作为对照：${s.title}`)
                              }}
                            >
                              载入对照
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      className="pacs-vaibtn ghost"
                      disabled={adopted}
                      onClick={() => { setAdopted(true); showToast('已采纳 AI 建议为检索样板（演示）') }}
                    >
                      {adopted ? '已采纳为检索样板' : '采纳为检索样板'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          {!aiOpen && (
            <p className="pacs-vfoot-hint">
              点右上角「AI 辅助」，勾选序列图后开始分析：服务端渲染所选影像喂 VLM，给出所见 / 病灶与相似病例。
            </p>
          )}
        </aside>
      </div>
      {toast}
    </div>
  )
}

function ViewPane({
  stageRef,
  variant,
  kind,
  roiLabel = '病灶',
  invert,
  flip,
  rotate,
  tool,
  onClick,
  info,
  footer,
  roi,
  anns,
  pending,
  isRef,
}: {
  stageRef?: RefObject<HTMLDivElement | null>
  variant: number
  kind: XrayKind
  /** 病灶框角标文字（如「病灶1」） */
  roiLabel?: string
  invert: boolean
  flip: boolean
  rotate: number
  tool: ViewTool
  onClick: (e: MouseEvent<HTMLDivElement>) => void
  info: ReactNode
  footer: string
  roi: { x: number; y: number; w: number; h: number } | null
  anns: Annotation[]
  pending: [number, number][]
  isRef: boolean
}) {
  const cross = (tool === '测量' || tool === '角度' || tool === '范围') && !isRef
  return (
    <>
      <div
        ref={stageRef}
        className={`pacs-stage${cross ? ' is-cross' : ''}`}
        onClick={onClick}
      >
        <div
          className="pacs-img"
          style={{
            filter: invert ? 'invert(1)' : undefined,
            transform: `rotate(${rotate}deg) scaleX(${flip ? -1 : 1})`,
          }}
        >
          <MockXray variant={variant} kind={kind} />
          {roi && (
            <svg className="pacs-roi" viewBox="0 0 512 512" aria-hidden="true">
              <rect x={roi.x} y={roi.y} width={roi.w} height={roi.h} fill="rgba(245, 158, 11, 0.10)" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="7 5" />
              <text x={roi.x + 4} y={roi.y - 6} fill="#fbbf24" fontSize="13" fontWeight="600">{roiLabel}</text>
            </svg>
          )}
        </div>

        {/* 测量标注层（屏幕坐标，不随影像旋转 / 反色） */}
        {(anns.length > 0 || pending.length > 0) && (
          <svg className="pacs-ann" viewBox="0 0 512 512" aria-hidden="true">
            {anns.map((a, i) => {
              if (a.type === 'measure') {
                const [p, q] = a.pts
                const mid: [number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 8]
                return (
                  <g key={i}>
                    <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#38bdf8" strokeWidth="2.2" />
                    <circle cx={p[0]} cy={p[1]} r="3.5" fill="#38bdf8" />
                    <circle cx={q[0]} cy={q[1]} r="3.5" fill="#38bdf8" />
                    <text x={mid[0]} y={mid[1]} fill="#7dd3fc" fontSize="14" fontWeight="600" textAnchor="middle">
                      {(dist(p, q) * 0.62).toFixed(1)} mm
                    </text>
                  </g>
                )
              }
              if (a.type === 'angle') {
                const [p, v, q] = a.pts
                const a1 = Math.atan2(p[1] - v[1], p[0] - v[0])
                const a2 = Math.atan2(q[1] - v[1], q[0] - v[0])
                let deg = Math.abs(((a2 - a1) * 180) / Math.PI)
                if (deg > 180) deg = 360 - deg
                return (
                  <g key={i}>
                    <polyline points={`${p[0]},${p[1]} ${v[0]},${v[1]} ${q[0]},${q[1]}`} fill="none" stroke="#f472b6" strokeWidth="2.2" />
                    <circle cx={v[0]} cy={v[1]} r="3.5" fill="#f472b6" />
                    <text x={v[0] + 8} y={v[1] - 8} fill="#f9a8d4" fontSize="14" fontWeight="600">{deg.toFixed(1)}°</text>
                  </g>
                )
              }
              const [p, q] = a.pts
              const x = Math.min(p[0], q[0])
              const y = Math.min(p[1], q[1])
              const w = Math.abs(p[0] - q[0])
              const h = Math.abs(p[1] - q[1])
              return (
                <g key={i}>
                  <rect x={x} y={y} width={w} height={h} fill="rgba(56, 189, 248, 0.08)" stroke="#38bdf8" strokeWidth="2" />
                  <text x={x + 4} y={y - 6} fill="#7dd3fc" fontSize="13" fontWeight="600">{w} × {h} px</text>
                </g>
              )
            })}
            {pending.map((p, i) => (
              <circle key={`p-${i}`} cx={p[0]} cy={p[1]} r="4" fill="#fbbf24" />
            ))}
          </svg>
        )}

        {info && <div className="pacs-vinfo">{info}</div>}
      </div>
      <div className="pacs-vfoot">{footer}</div>
    </>
  )
}