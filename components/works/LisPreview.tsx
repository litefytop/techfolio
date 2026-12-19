'use client'

// LIS 客户端演示（详情浮层「在线演示」tab）：把 hip-client 的 LIS 工作台模块移植为可交互 Web demo。
// 逐屏镜像真实客户端（src/app/lis）：
//   关联报告（报告筛选 → 关联患者：门诊医嘱 / 体检登记双队列 → 关联后弹出报告单）/
//   手工登记（模板选择 → 表单（HIS 医嘱填充 / 体检名单导入 / 实时提示箭头）→ 报告预览 → 打印 / 提交）/
//   历史（患者列表 → 历史报告弹窗 → 补打）/
//   模板编辑（模板 / 基本信息 / 信息列 / 项目 / 明细列 页签 + 右侧实时预览与缩放，镜像 template-editor）/
//   项目字典（LOINC 字段增删改查）。
// 检验报告单按 A5 横向（210×148mm，5mm 内边距）排版，模板渲染镜像 src/app/lis/print（paper / print-data / template-render）。
// 纯前端 mock：不连院内服务、不读真实检验数据；患者、报告与设备均为编造的泛化样例。

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowUp,
  IconBook,
  IconClipboardList,
  IconDatabase,
  IconDeviceFloppy,
  IconHistory,
  IconLink,
  IconPencil,
  IconPlus,
  IconPrinter,
  IconRefresh,
  IconSearch,
  IconTemplate,
  IconTrash,
} from '@tabler/icons-react'
import {
  HipChip,
  HipEmptyRow,
  HipHead,
  HipModal,
  HipPager,
  HipShell,
  useHipToast,
  type HipNavGroup,
} from './hip-ui'

// ---------- 常量 ----------

const CLINIC = '示例社区卫生服务中心'
const CURRENT_USER = { name: '李技师', role: '检验科 · 技师' }
const ENUM_NORMAL = new Set(['阴性', '正常', '淡黄色', '清晰'])
const ENUM_OPTIONS = ['阴性', '弱阳性', '1+', '2+', '3+']

// ---------- 项目字典（LOINC 字段，演示用子集） ----------

type FieldCategory = '血常规' | '尿常规' | '生化'
type FieldType = '数值' | '枚举'

interface FieldDef {
  code: string
  name: string
  abbr: string
  category: FieldCategory
  type: FieldType
  unit: string
  ref: string
  low?: number
  high?: number
  options?: string[]
}

const INITIAL_FIELDS: FieldDef[] = [
  // 血常规
  { code: '6690-2', name: '白细胞计数', abbr: 'WBC', category: '血常规', type: '数值', unit: '10^9/L', ref: '3.5–9.5', low: 3.5, high: 9.5 },
  { code: '789-8', name: '红细胞计数', abbr: 'RBC', category: '血常规', type: '数值', unit: '10^12/L', ref: '3.8–5.8', low: 3.8, high: 5.8 },
  { code: '718-7', name: '血红蛋白', abbr: 'HGB', category: '血常规', type: '数值', unit: 'g/L', ref: '115–175', low: 115, high: 175 },
  { code: '777-3', name: '血小板计数', abbr: 'PLT', category: '血常规', type: '数值', unit: '10^9/L', ref: '125–350', low: 125, high: 350 },
  { code: '4544-3', name: '红细胞压积', abbr: 'HCT', category: '血常规', type: '数值', unit: '%', ref: '35–50', low: 35, high: 50 },
  { code: '787-2', name: '平均红细胞体积', abbr: 'MCV', category: '血常规', type: '数值', unit: 'fL', ref: '82–100', low: 82, high: 100 },
  { code: '785-6', name: '平均红细胞血红蛋白量', abbr: 'MCH', category: '血常规', type: '数值', unit: 'pg', ref: '27–34', low: 27, high: 34 },
  { code: '786-4', name: '平均红细胞血红蛋白浓度', abbr: 'MCHC', category: '血常规', type: '数值', unit: 'g/L', ref: '316–354', low: 316, high: 354 },
  { code: '770-8', name: '中性粒细胞百分比', abbr: 'NEUT%', category: '血常规', type: '数值', unit: '%', ref: '40–75', low: 40, high: 75 },
  { code: '736-9', name: '淋巴细胞百分比', abbr: 'LYMPH%', category: '血常规', type: '数值', unit: '%', ref: '20–50', low: 20, high: 50 },
  { code: '5905-5', name: '单核细胞百分比', abbr: 'MONO%', category: '血常规', type: '数值', unit: '%', ref: '3–10', low: 3, high: 10 },
  { code: '713-8', name: '嗜酸性粒细胞百分比', abbr: 'EO%', category: '血常规', type: '数值', unit: '%', ref: '0.4–8.0', low: 0.4, high: 8.0 },
  { code: '751-8', name: '中性粒细胞绝对值', abbr: 'NEUT#', category: '血常规', type: '数值', unit: '10^9/L', ref: '1.8–6.3', low: 1.8, high: 6.3 },
  { code: '731-0', name: '淋巴细胞绝对值', abbr: 'LYMPH#', category: '血常规', type: '数值', unit: '10^9/L', ref: '1.1–3.2', low: 1.1, high: 3.2 },
  { code: '742-7', name: '单核细胞绝对值', abbr: 'MONO#', category: '血常规', type: '数值', unit: '10^9/L', ref: '0.1–0.6', low: 0.1, high: 0.6 },
  { code: '711-2', name: '嗜酸性粒细胞绝对值', abbr: 'EO#', category: '血常规', type: '数值', unit: '10^9/L', ref: '0.02–0.52', low: 0.02, high: 0.52 },
  { code: '706-2', name: '嗜碱性粒细胞百分比', abbr: 'BASO%', category: '血常规', type: '数值', unit: '%', ref: '0.0–1.0', low: 0, high: 1.0 },
  { code: '704-7', name: '嗜碱性粒细胞绝对值', abbr: 'BASO#', category: '血常规', type: '数值', unit: '10^9/L', ref: '0.0–0.06', low: 0, high: 0.06 },
  { code: '788-0', name: '红细胞分布宽度变异系数', abbr: 'RDW-CV', category: '血常规', type: '数值', unit: '%', ref: '11.5–14.5', low: 11.5, high: 14.5 },
  { code: '21000-5', name: '红细胞分布宽度标准差', abbr: 'RDW-SD', category: '血常规', type: '数值', unit: 'fL', ref: '39.0–46.0', low: 39, high: 46 },
  { code: '32623-1', name: '平均血小板体积', abbr: 'MPV', category: '血常规', type: '数值', unit: 'fL', ref: '9.4–12.6', low: 9.4, high: 12.6 },
  { code: '32207-3', name: '血小板分布宽度', abbr: 'PDW', category: '血常规', type: '数值', unit: 'fL', ref: '9.0–17.0', low: 9, high: 17 },
  { code: '51637-7', name: '血小板压积', abbr: 'PCT', category: '血常规', type: '数值', unit: '%', ref: '0.108–0.282', low: 0.108, high: 0.282 },
  { code: '96354-6', name: '大血小板比率', abbr: 'P-LCR', category: '血常规', type: '数值', unit: '%', ref: '13.0–43.0', low: 13, high: 43 },
  { code: '43743-4', name: '有核红细胞百分比', abbr: 'NRBC%', category: '血常规', type: '数值', unit: '%', ref: '0.0–0.2', low: 0, high: 0.2 },
  { code: '48386-7', name: '有核红细胞绝对值', abbr: 'NRBC#', category: '血常规', type: '数值', unit: '10^9/L', ref: '0.0–0.02', low: 0, high: 0.02 },
  // 尿常规
  { code: '5778-6', name: '颜色', abbr: 'COL', category: '尿常规', type: '枚举', unit: '', ref: '淡黄色', options: ['淡黄色', '黄色', '深黄色', '红色'] },
  { code: '32167-9', name: '透明度', abbr: 'CLA', category: '尿常规', type: '枚举', unit: '', ref: '清晰', options: ['清晰', '微浑', '浑浊'] },
  { code: '5804-0', name: '尿蛋白', abbr: 'PRO', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '2339-8', name: '尿糖', abbr: 'UGLU', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '5796-8', name: '尿胆红素', abbr: 'BIL', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ['阴性', '阳性'] },
  { code: '5797-6', name: '尿酮体', abbr: 'KET', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '5811-5', name: '尿比重', abbr: 'SG', category: '尿常规', type: '数值', unit: '', ref: '1.003–1.030', low: 1.003, high: 1.03 },
  { code: '5794-3', name: '尿隐血', abbr: 'BLD', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '2756-5', name: '尿酸碱度', abbr: 'pH', category: '尿常规', type: '数值', unit: '', ref: '5.0–8.0', low: 5.0, high: 8.0 },
  { code: '5795-0', name: '尿胆原', abbr: 'URO', category: '尿常规', type: '枚举', unit: '', ref: '正常', options: ['正常', '升高'] },
  { code: '5798-4', name: '尿亚硝酸盐', abbr: 'NIT', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ['阴性', '阳性'] },
  { code: '5796-0', name: '白细胞酯酶', abbr: 'LE', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '5799-2', name: '尿白细胞', abbr: 'LEU', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  { code: '5795-2', name: '维生素C', abbr: 'VC', category: '尿常规', type: '枚举', unit: '', ref: '阴性', options: ENUM_OPTIONS },
  // 生化
  { code: '1742-6', name: '丙氨酸氨基转移酶', abbr: 'ALT', category: '生化', type: '数值', unit: 'U/L', ref: '9–50', low: 9, high: 50 },
  { code: '1743-4', name: '天门冬氨酸氨基转移酶', abbr: 'AST', category: '生化', type: '数值', unit: 'U/L', ref: '15–40', low: 15, high: 40 },
  { code: '2345-7', name: '葡萄糖', abbr: 'GLU', category: '生化', type: '数值', unit: 'mmol/L', ref: '3.9–6.1', low: 3.9, high: 6.1 },
  { code: '2160-0', name: '肌酐', abbr: 'CREA', category: '生化', type: '数值', unit: 'μmol/L', ref: '44–106', low: 44, high: 106 },
  { code: '3094-0', name: '尿素', abbr: 'UREA', category: '生化', type: '数值', unit: 'mmol/L', ref: '2.6–7.5', low: 2.6, high: 7.5 },
  { code: '2093-3', name: '总胆固醇', abbr: 'TC', category: '生化', type: '数值', unit: 'mmol/L', ref: '＜5.2', high: 5.2 },
  { code: '2085-9', name: '高密度脂蛋白胆固醇', abbr: 'HDL-C', category: '生化', type: '数值', unit: 'mmol/L', ref: '＞1.0', low: 1.0 },
  { code: '2571-8', name: '甘油三酯', abbr: 'TG', category: '生化', type: '数值', unit: 'mmol/L', ref: '＜1.7', high: 1.7 },
  { code: '1751-7', name: '白蛋白', abbr: 'ALB', category: '生化', type: '数值', unit: 'g/L', ref: '40–55', low: 40, high: 55 },
  { code: '1975-2', name: '总胆红素', abbr: 'TBIL', category: '生化', type: '数值', unit: 'μmol/L', ref: '3.4–20.5', low: 3.4, high: 20.5 },
  { code: '6768-6', name: '碱性磷酸酶', abbr: 'ALP', category: '生化', type: '数值', unit: 'U/L', ref: '45–125', low: 45, high: 125 },
  { code: '2531-2', name: '尿酸', abbr: 'UA', category: '生化', type: '数值', unit: 'μmol/L', ref: '208–428', low: 208, high: 428 },
]

const BLOOD_CODES = INITIAL_FIELDS.filter((f) => f.category === '血常规').map((f) => f.code)
const URINE_CODES = INITIAL_FIELDS.filter((f) => f.category === '尿常规').map((f) => f.code)
const BIO_CODES = INITIAL_FIELDS.filter((f) => f.category === '生化').map((f) => f.code)

const fieldMapOf = (list: FieldDef[]) => Object.fromEntries(list.map((f) => [f.code, f])) as Record<string, FieldDef>

function calcFlag(def: FieldDef, value: string): string {
  const v = value.trim()
  if (!v) return ''
  if (def.type === '枚举') return ENUM_NORMAL.has(v) ? '' : '异常'
  const n = Number(v)
  if (Number.isNaN(n)) return ''
  if (def.low != null && n < def.low) return '↓'
  if (def.high != null && n > def.high) return '↑'
  return ''
}

interface ResultItem {
  code: string
  name: string
  result: string
  unit: string
  ref: string
  flag?: string
}

function buildItems(codes: string[], values: Record<string, string>, defs: FieldDef[] = INITIAL_FIELDS): ResultItem[] {
  const map = fieldMapOf(defs)
  return codes.map((code) => {
    const d = map[code]
    if (!d) return { code, name: code, result: '', unit: '', ref: '' }
    const result = values[d.abbr] ?? ''
    return { code, name: d.name, result, unit: d.unit, ref: d.ref, flag: calcFlag(d, result) }
  })
}

// ---------- 待关联报告（mock，全部编造） ----------

interface LisReport {
  key: string
  device: string
  sample: string
  category: string
  time: string
  items: ResultItem[]
}

const INITIAL_PENDING: LisReport[] = [
  {
    key: 'A1_0101_20261219091230', device: '血球仪 A1', sample: '0101', category: '全血 / 血常规', time: '2026-12-19 09:12',
    items: buildItems(BLOOD_CODES, { WBC: '6.72', RBC: '4.38', HGB: '132', PLT: '218', HCT: '40.2', MCV: '91.8', MCH: '30.1', MCHC: '328', 'NEUT%': '62.4', 'LYMPH%': '30.1', 'MONO%': '6.2', 'EO%': '1.1', 'NEUT#': '4.19', 'LYMPH#': '2.02', 'MONO#': '0.42', 'EO#': '0.07', 'BASO%': '0.2', 'BASO#': '0.01', 'RDW-CV': '12.8', 'RDW-SD': '42.1', MPV: '10.6', PDW: '12.4', PCT: '0.231', 'P-LCR': '24.5', 'NRBC%': '0.0', 'NRBC#': '0.00' }),
  },
  {
    key: 'A1_0102_20261219092105', device: '血球仪 A1', sample: '0102', category: '全血 / 血常规', time: '2026-12-19 09:21',
    items: buildItems(BLOOD_CODES, { WBC: '11.8', RBC: '4.51', HGB: '136', PLT: '204', HCT: '41.8', MCV: '92.6', MCH: '30.2', MCHC: '325', 'NEUT%': '82.1', 'LYMPH%': '12.4', 'MONO%': '4.8', 'EO%': '0.6', 'NEUT#': '9.69', 'LYMPH#': '1.46', 'MONO#': '0.57', 'EO#': '0.07', 'BASO%': '0.1', 'BASO#': '0.01', 'RDW-CV': '12.4', 'RDW-SD': '41.0', MPV: '11.2', PDW: '13.8', PCT: '0.228', 'P-LCR': '28.6', 'NRBC%': '0.0', 'NRBC#': '0.00' }),
  },
  {
    key: 'B1_0215_20261219093044', device: '生化仪 B1', sample: '0215', category: '血清 / 生化', time: '2026-12-19 09:30',
    items: buildItems(BIO_CODES, { ALT: '24', AST: '21', GLU: '6.4', CREA: '78', UREA: '5.2', TC: '5.6', 'HDL-C': '1.25', TG: '1.52', ALB: '44', TBIL: '12.1', ALP: '76', UA: '352' }),
  },
  {
    key: 'U1_0033_20261219094012', device: '尿液分析仪 U1', sample: '0033', category: '尿液 / 尿常规', time: '2026-12-19 09:40',
    items: buildItems(URINE_CODES, { COL: '淡黄色', CLA: '清晰', PRO: '阴性', UGLU: '阴性', BIL: '阴性', KET: '阴性', SG: '1.018', BLD: '阴性', pH: '6.0', URO: '正常', NIT: '阴性', LE: '阴性', LEU: '阴性', VC: '阴性' }),
  },
  {
    key: 'A1_0105_20261219095520', device: '血球仪 A1', sample: '0105', category: '全血 / 血常规', time: '2026-12-19 09:55',
    items: buildItems(BLOOD_CODES, { WBC: '5.21', RBC: '4.12', HGB: '118', PLT: '236', HCT: '36.9', MCV: '89.6', MCH: '28.6', MCHC: '320', 'NEUT%': '56.2', 'LYMPH%': '35.4', 'MONO%': '6.7', 'EO%': '1.2', 'NEUT#': '2.93', 'LYMPH#': '1.84', 'MONO#': '0.35', 'EO#': '0.06', 'BASO%': '0.5', 'BASO#': '0.03', 'RDW-CV': '13.0', 'RDW-SD': '43.2', MPV: '10.1', PDW: '11.6', PCT: '0.238', 'P-LCR': '22.4', 'NRBC%': '0.0', 'NRBC#': '0.00' }),
  },
  {
    key: 'B1_0218_20261219100410', device: '生化仪 B1', sample: '0218', category: '血清 / 生化', time: '2026-12-19 10:04',
    items: buildItems(BIO_CODES, { ALT: '31', AST: '26', GLU: '7.8', CREA: '82', UREA: '5.6', TC: '5.1', 'HDL-C': '1.18', TG: '1.86', ALB: '42', TBIL: '14.2', ALP: '88', UA: '396' }),
  },
  {
    key: 'A1_0108_20261219101533', device: '血球仪 A1', sample: '0108', category: '全血 / 血常规', time: '2026-12-19 10:15',
    items: buildItems(BLOOD_CODES, { WBC: '7.02', RBC: '4.26', HGB: '128', PLT: '196', HCT: '39.1', MCV: '91.8', MCH: '30.0', MCHC: '327', 'NEUT%': '58.6', 'LYMPH%': '34.0', 'MONO%': '5.9', 'EO%': '1.3', 'NEUT#': '4.11', 'LYMPH#': '2.39', 'MONO#': '0.41', 'EO#': '0.09', 'BASO%': '0.2', 'BASO#': '0.01', 'RDW-CV': '12.6', 'RDW-SD': '41.8', MPV: '10.4', PDW: '12.0', PCT: '0.204', 'P-LCR': '23.8', 'NRBC%': '0.0', 'NRBC#': '0.00' }),
  },
]

// ---------- 关联患者弹窗的两个队列 ----------

interface HisOrder {
  id: string
  name: string
  sex: '男' | '女'
  age: number
  item: string
  dept: string
  date: string
}

const HIS_QUEUE: HisOrder[] = [
  { id: 'his-1', name: '陈秀兰', sex: '女', age: 62, item: '血常规', dept: '内科门诊', date: '2026-12-19 09:05' },
  { id: 'his-2', name: '林建国', sex: '男', age: 57, item: '血常规+CRP', dept: '内科门诊', date: '2026-12-19 08:40' },
  { id: 'his-3', name: '王丽华', sex: '女', age: 45, item: '尿常规', dept: '中医科', date: '2026-12-19 09:10' },
  { id: 'his-4', name: '张伟明', sex: '男', age: 68, item: '生化全套', dept: '内科门诊', date: '2026-12-19 08:22' },
  { id: 'his-5', name: '黄淑珍', sex: '女', age: 54, item: '血常规', dept: '骨科门诊', date: '2026-12-19 09:30' },
  { id: 'his-6', name: '刘志强', sex: '男', age: 39, item: '生化全套', dept: '急诊科', date: '2026-12-19 09:45' },
  { id: 'his-7', name: '郑小梅', sex: '女', age: 31, item: '血常规', dept: '妇产科门诊', date: '2026-12-19 09:52' },
  { id: 'his-8', name: '吴国平', sex: '男', age: 71, item: '尿常规', dept: '内科门诊', date: '2026-12-19 09:58' },
]

interface ExamPerson {
  id: string
  name: string
  sex: '男' | '女'
  age: number
  date: string
  region: string
  reports: number
}

const EXAM_QUEUE: ExamPerson[] = [
  { id: 'ex-1', name: '周敏', sex: '女', age: 48, date: '2026-12-19', region: '城东片区', reports: 0 },
  { id: 'ex-2', name: '蔡文杰', sex: '男', age: 26, date: '2026-12-19', region: '城东片区', reports: 1 },
  { id: 'ex-3', name: '孙桂芳', sex: '女', age: 60, date: '2026-12-19', region: '城北片区', reports: 0 },
  { id: 'ex-4', name: '何志明', sex: '男', age: 52, date: '2026-12-19', region: '城北片区', reports: 0 },
  { id: 'ex-5', name: '罗雪梅', sex: '女', age: 35, date: '2026-12-19', region: '城南片区', reports: 2 },
  { id: 'ex-6', name: '高建华', sex: '男', age: 64, date: '2026-12-19', region: '城南片区', reports: 0 },
]

// ---------- 历史报告（mock） ----------

interface HistoryReport {
  id: string
  date: string
  source: '门诊' | '体检'
  device: string
  reportKey: string
  items: ResultItem[]
}

interface HistoryPatient {
  id: string
  name: string
  sex: '男' | '女'
  age: number
  lastVisit: string
  reports: HistoryReport[]
}

const HISTORY_PATIENTS: HistoryPatient[] = [
  {
    id: 'hp-1', name: '陈秀兰', sex: '女', age: 62, lastVisit: '2026-12-19',
    reports: [
      { id: 'h-1a', date: '2026-12-19', source: '门诊', device: '血球仪 A1', reportKey: 'A1_0101_20261219091230', items: buildItems(BLOOD_CODES, { WBC: '6.72', RBC: '4.38', HGB: '132', PLT: '218', HCT: '40.2', MCV: '91.8', MCH: '30.1', MCHC: '328', 'NEUT%': '62.4', 'LYMPH%': '30.1', 'MONO%': '6.2', 'EO%': '1.1', 'NEUT#': '4.19', 'LYMPH#': '2.02', 'MONO#': '0.42', 'EO#': '0.07', 'BASO%': '0.2', 'BASO#': '0.01', 'RDW-CV': '12.8', 'RDW-SD': '42.1', MPV: '10.6', PDW: '12.4', PCT: '0.231', 'P-LCR': '24.5', 'NRBC%': '0.0', 'NRBC#': '0.00' }) },
      { id: 'h-1b', date: '2026-08-12', source: '门诊', device: '生化仪 B1', reportKey: 'B1_0187_20260812084510', items: buildItems(BIO_CODES, { ALT: '26', AST: '23', GLU: '6.2', CREA: '74', UREA: '4.9', TC: '5.4', 'HDL-C': '1.28', TG: '1.45', ALB: '45', TBIL: '11.2', ALP: '74', UA: '340' }) },
      { id: 'h-1c', date: '2025-11-03', source: '体检', device: '血球仪 A1', reportKey: 'A1_0062_20251103101502', items: buildItems(BLOOD_CODES, { WBC: '6.15', RBC: '4.31', HGB: '129', PLT: '210', HCT: '39.6', MCV: '91.9', MCH: '29.9', MCHC: '326', 'NEUT%': '60.4', 'LYMPH%': '31.2', 'MONO%': '6.5', 'EO%': '1.3', 'NEUT#': '3.71', 'LYMPH#': '1.92', 'MONO#': '0.40', 'EO#': '0.08', 'BASO%': '0.6', 'BASO#': '0.04', 'RDW-CV': '12.9', 'RDW-SD': '42.4', MPV: '10.3', PDW: '11.9', PCT: '0.216', 'P-LCR': '23.1', 'NRBC%': '0.0', 'NRBC#': '0.00' }) },
    ],
  },
  {
    id: 'hp-2', name: '林建国', sex: '男', age: 57, lastVisit: '2026-12-19',
    reports: [
      { id: 'h-2a', date: '2026-12-19', source: '门诊', device: '血球仪 A1', reportKey: 'A1_0102_20261219092105', items: buildItems(BLOOD_CODES, { WBC: '11.8', RBC: '4.51', HGB: '136', PLT: '204', HCT: '41.8', MCV: '92.6', MCH: '30.2', MCHC: '325', 'NEUT%': '82.1', 'LYMPH%': '12.4', 'MONO%': '4.8', 'EO%': '0.6', 'NEUT#': '9.69', 'LYMPH#': '1.46', 'MONO#': '0.57', 'EO#': '0.07', 'BASO%': '0.1', 'BASO#': '0.01', 'RDW-CV': '12.4', 'RDW-SD': '41.0', MPV: '11.2', PDW: '13.8', PCT: '0.228', 'P-LCR': '28.6', 'NRBC%': '0.0', 'NRBC#': '0.00' }) },
      { id: 'h-2b', date: '2026-06-28', source: '门诊', device: '生化仪 B1', reportKey: 'B1_0131_20260628112033', items: buildItems(BIO_CODES, { ALT: '34', AST: '28', GLU: '5.8', CREA: '88', UREA: '5.8', TC: '4.9', 'HDL-C': '1.12', TG: '1.62', ALB: '43', TBIL: '13.6', ALP: '82', UA: '410' }) },
    ],
  },
  {
    id: 'hp-3', name: '周敏', sex: '女', age: 48, lastVisit: '2026-12-19',
    reports: [
      { id: 'h-3a', date: '2026-12-19', source: '体检', device: '尿液分析仪 U1', reportKey: 'U1_0033_20261219094012', items: buildItems(URINE_CODES, { COL: '淡黄色', CLA: '清晰', PRO: '阴性', UGLU: '阴性', BIL: '阴性', KET: '阴性', SG: '1.018', BLD: '阴性', pH: '6.0', URO: '正常', NIT: '阴性', LE: '阴性', LEU: '阴性', VC: '阴性' }) },
      { id: 'h-3b', date: '2025-12-08', source: '体检', device: '尿液分析仪 U1', reportKey: 'U1_0021_20251208093345', items: buildItems(URINE_CODES, { COL: '淡黄色', CLA: '清晰', PRO: '阴性', UGLU: '阴性', BIL: '阴性', KET: '阴性', SG: '1.020', BLD: '阴性', pH: '6.5', URO: '正常', NIT: '阴性', LE: '弱阳性', LEU: '弱阳性', VC: '阴性' }) },
    ],
  },
  {
    id: 'hp-4', name: '吴国平', sex: '男', age: 71, lastVisit: '2026-12-18',
    reports: [
      { id: 'h-4a', date: '2026-12-18', source: '门诊', device: '生化仪 B1', reportKey: 'B1_0211_20261218101408', items: buildItems(BIO_CODES, { ALT: '22', AST: '20', GLU: '7.6', CREA: '96', UREA: '6.4', TC: '5.0', 'HDL-C': '1.04', TG: '1.38', ALB: '40', TBIL: '15.1', ALP: '92', UA: '436' }) },
    ],
  },
]

// ---------- 手工登记模板 ----------

type ManualTemplateId = 'blood' | 'urine' | 'bio'

interface ManualTpl {
  id: ManualTemplateId
  label: string
  reportTitle: string
  specimen: string
  device: string
  codes: string[]
  defaults: Record<string, string>
}

const MANUAL_TEMPLATES: ManualTpl[] = [
  {
    id: 'blood', label: '血常规', reportTitle: '血常规检验报告单', specimen: '静脉血', device: '血球仪 A1', codes: BLOOD_CODES,
    defaults: { WBC: '6.20', RBC: '4.52', HGB: '138', PLT: '226', HCT: '41.5', MCV: '91.8', MCH: '30.5', MCHC: '332', 'NEUT%': '61.2', 'LYMPH%': '30.8', 'MONO%': '6.0', 'EO%': '1.6', 'NEUT#': '3.79', 'LYMPH#': '1.91', 'MONO#': '0.37', 'EO#': '0.10', 'BASO%': '0.4', 'BASO#': '0.02', 'RDW-CV': '12.7', 'RDW-SD': '41.6', MPV: '10.5', PDW: '12.2', PCT: '0.237', 'P-LCR': '24.0', 'NRBC%': '0.0', 'NRBC#': '0.00' },
  },
  {
    id: 'urine', label: '尿常规', reportTitle: '尿常规检验报告单', specimen: '中段尿', device: '尿液分析仪 U1', codes: URINE_CODES,
    defaults: { COL: '淡黄色', CLA: '清晰', PRO: '阴性', UGLU: '阴性', BIL: '阴性', KET: '阴性', SG: '1.018', BLD: '阴性', pH: '6.0', URO: '正常', NIT: '阴性', LE: '阴性', LEU: '阴性', VC: '阴性' },
  },
  {
    id: 'bio', label: '生化全套', reportTitle: '生化检验报告单', specimen: '血清', device: '生化仪 B1', codes: BIO_CODES,
    defaults: { ALT: '24', AST: '22', GLU: '5.4', CREA: '76', UREA: '5.1', TC: '4.6', 'HDL-C': '1.32', TG: '1.18', ALB: '45', TBIL: '11.8', ALP: '72', UA: '348' },
  },
]

const TEMPLATE_OF_ITEM = (item: string): ManualTemplateId => {
  if (item.includes('尿')) return 'urine'
  if (item.includes('生化')) return 'bio'
  return 'blood'
}

// ---------- 检验报告打印模板（A5 横向 210×148mm，镜像 hip-client src/app/lis/print） ----------

const LAB_PHONE = '0663-8000120'
const LAB_TODAY = '2026-12-19'
const LAB_FONT_FAMILY = "SimSun, '宋体', serif"
const LAB_FONT_OPTIONS = [
  { label: '宋体（默认）', value: LAB_FONT_FAMILY },
  { label: '黑体', value: "SimHei, '黑体', sans-serif" },
  { label: '楷体', value: "KaiTi, '楷体', serif" },
  { label: '仿宋', value: "FangSong, '仿宋', serif" },
  { label: '微软雅黑', value: "'Microsoft YaHei', '微软雅黑', sans-serif" },
]
const LAB_FONT_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24]

type LabLayout = 'dual' | 'single'
const LAB_LAYOUT_LABELS: Record<LabLayout, string> = { dual: '双栏（左右分栏）', single: '单栏' }

type LabItemField = 'name' | 'en' | 'result' | 'hint' | 'unit' | 'ref'
const LAB_ITEM_FIELDS: { label: string; value: LabItemField }[] = [
  { label: '项目名', value: 'name' },
  { label: '英文缩写', value: 'en' },
  { label: '结果', value: 'result' },
  { label: '提示（↑↓）', value: 'hint' },
  { label: '单位', value: 'unit' },
  { label: '参考值', value: 'ref' },
]

type LabAlign = 'left' | 'center' | 'right'
const LAB_ALIGN_OPTIONS: { label: string; value: LabAlign }[] = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
]

interface LabColumn {
  field: LabItemField
  label: string
  /** 列宽（mm） */
  width: number
  align?: LabAlign
  indent?: boolean
}

interface LabCell {
  label: string
  /** 变量名（如 patient_name / apply_id / collect_time），打印时按变量取值 */
  field: string
  /** 格宽（mm），缺省 48 */
  width?: number
}

interface LabTemplate {
  id: string
  name: string
  /** 报告单完整标题 */
  title: string
  /** 机构名（用于水印） */
  clinic: string
  /** 免责声明中的检验科电话 */
  phone: string
  watermark: boolean
  watermarkOpacity?: number
  layout: LabLayout
  headerCells: LabCell[]
  footerCells: LabCell[]
  bodyColumns: LabColumn[]
  /** 每栏（双栏）或每页（单栏）行数 */
  rowsPerPage: number
  rowGap?: number
  infoRowGap?: number
  infoTableGap?: number
  titleFontSize?: number
  infoFontSize?: number
  bodyFontSize?: number
  fontFamily?: string
  /** 模板包含的检验项目编码，顺序即打印顺序 */
  items: string[]
  updated: string
}

/** 表头 / 表尾变量格（列宽按 198mm 内容宽收敛，镜像 hip-client DEFAULT_HEADER_CELLS / DEFAULT_FOOTER_CELLS） */
const LAB_DEFAULT_HEADER_CELLS: LabCell[] = [
  { label: '姓名:', field: 'patient_name', width: 33 },
  { label: '科室:', field: 'apply_department', width: 51 },
  { label: '检验号:', field: 'apply_id', width: 42 },
  { label: '标本类型:', field: 'sample_source', width: 65 },
  { label: '性别:', field: 'sex', width: 33 },
  { label: '就诊号:', field: 'visit_id', width: 51 },
  { label: '标本号:', field: 'sample_id', width: 42 },
  { label: '采样时间:', field: 'collect_time', width: 65 },
  { label: '年龄:', field: 'age', width: 33 },
  { label: '床位号:', field: 'bed_no', width: 51 },
  { label: '病人类型:', field: 'patient_type', width: 42 },
  { label: '检测设备:', field: 'sending_device', width: 65 },
]

const LAB_DEFAULT_FOOTER_CELLS: LabCell[] = [
  { label: '申请医生:', field: 'apply_doctor', width: 62 },
  { label: '检验医生:', field: 'collector', width: 62 },
  { label: '复核医生:', field: 'review_doctor', width: 62 },
  { label: '申请时间:', field: 'apply_time', width: 62 },
  { label: '检验日期:', field: 'observed_time', width: 62 },
  { label: '报告时间:', field: 'report_time', width: 62 },
]

/** 可用变量清单（信息列「数据字段」输入建议） */
const LAB_VARIABLE_KEYS: { key: string; label: string }[] = [
  { key: 'patient_name', label: '姓名' }, { key: 'sex', label: '性别' }, { key: 'age', label: '年龄' },
  { key: 'apply_department', label: '科室' }, { key: 'apply_id', label: '检验号' }, { key: 'visit_id', label: '就诊号' },
  { key: 'sample_id', label: '标本号' }, { key: 'sample_source', label: '标本类型' }, { key: 'patient_type', label: '病人类型' },
  { key: 'bed_no', label: '床位号' }, { key: 'collect_time', label: '采样时间' }, { key: 'sending_device', label: '检测设备' },
  { key: 'apply_doctor', label: '申请医生' }, { key: 'collector', label: '检验医生' }, { key: 'review_doctor', label: '复核医生' },
  { key: 'apply_time', label: '申请时间' }, { key: 'observed_time', label: '检验日期' }, { key: 'report_time', label: '报告时间' },
]

/** 各版式的默认明细列（镜像 BODY_COLUMN_PRESETS：血常规 / 尿常规为双栏半宽，生化为单栏整宽） */
const LAB_COLUMN_PRESETS: Record<'blood' | 'chemistry' | 'urine', LabColumn[]> = {
  blood: [
    { field: 'name', label: '项目', width: 45, indent: true },
    { field: 'result', label: '结果', width: 15 },
    { field: 'unit', label: '单位', width: 15 },
    { field: 'ref', label: '参考值', width: 24, align: 'center' },
  ],
  chemistry: [
    { field: 'name', label: '项目', width: 57, indent: true },
    { field: 'en', label: '简称', width: 28 },
    { field: 'result', label: '结果', width: 28 },
    { field: 'hint', label: '提示', width: 28 },
    { field: 'unit', label: '单位', width: 28 },
    { field: 'ref', label: '参考值', width: 29, align: 'center' },
  ],
  urine: [
    { field: 'name', label: '检验项目', width: 33 },
    { field: 'result', label: '结果', width: 16, align: 'center' },
    { field: 'hint', label: '提示', width: 17, align: 'center' },
    { field: 'ref', label: '参考值范围', width: 33 },
  ],
}

/** 内置模板：版式 / 行数 / 间距 / 字号镜像 hip-client BUILTIN_TEMPLATES，按演示字典的项目数微调行数与字号使纸面充实 */
const BUILTIN_LAB_TEMPLATES: LabTemplate[] = [
  {
    id: 'builtin-hematology', name: '血常规（双栏）', title: `${CLINIC}检验报告单`, clinic: CLINIC, phone: LAB_PHONE,
    watermark: true, fontFamily: LAB_FONT_FAMILY, layout: 'dual',
    headerCells: LAB_DEFAULT_HEADER_CELLS, footerCells: LAB_DEFAULT_FOOTER_CELLS, bodyColumns: LAB_COLUMN_PRESETS.blood,
    rowsPerPage: 13, rowGap: 1, infoRowGap: 1, infoTableGap: 1,
    titleFontSize: 20, infoFontSize: 13, bodyFontSize: 13, items: [...BLOOD_CODES], updated: '2026-12-16 09:10',
  },
  {
    id: 'builtin-chemistry', name: '生化（单栏）', title: `${CLINIC}检验报告单`, clinic: CLINIC, phone: LAB_PHONE,
    watermark: true, fontFamily: LAB_FONT_FAMILY, layout: 'single',
    headerCells: LAB_DEFAULT_HEADER_CELLS, footerCells: LAB_DEFAULT_FOOTER_CELLS, bodyColumns: LAB_COLUMN_PRESETS.chemistry,
    rowsPerPage: 8, rowGap: 3, infoRowGap: 1, infoTableGap: 1,
    titleFontSize: 20, infoFontSize: 15, bodyFontSize: 15, items: [...BIO_CODES], updated: '2026-12-16 09:12',
  },
  {
    id: 'builtin-urine', name: '尿常规（双栏）', title: `${CLINIC}尿常规检验报告单`, clinic: CLINIC, phone: LAB_PHONE,
    watermark: true, fontFamily: LAB_FONT_FAMILY, layout: 'dual',
    headerCells: LAB_DEFAULT_HEADER_CELLS, footerCells: LAB_DEFAULT_FOOTER_CELLS, bodyColumns: LAB_COLUMN_PRESETS.urine,
    rowsPerPage: 7, rowGap: 4, infoRowGap: 1, infoTableGap: 1,
    titleFontSize: 20, infoFontSize: 15, bodyFontSize: 15, items: [...URINE_CODES], updated: '2026-12-16 09:15',
  },
]

function cloneLabTemplate(t: LabTemplate): LabTemplate {
  return {
    ...t,
    headerCells: t.headerCells.map((c) => ({ ...c })),
    footerCells: t.footerCells.map((c) => ({ ...c })),
    bodyColumns: t.bodyColumns.map((c) => ({ ...c })),
    items: [...t.items],
  }
}

/** 新建空白模板（与 hip-client emptyPrintTemplate 同构） */
function emptyLabTemplate(): LabTemplate {
  return {
    id: `lab-${Date.now()}`, name: '', title: '', clinic: CLINIC, phone: LAB_PHONE,
    watermark: true, fontFamily: LAB_FONT_FAMILY, layout: 'dual',
    headerCells: LAB_DEFAULT_HEADER_CELLS.map((c) => ({ ...c })),
    footerCells: LAB_DEFAULT_FOOTER_CELLS.map((c) => ({ ...c })),
    bodyColumns: LAB_COLUMN_PRESETS.blood.map((c) => ({ ...c })),
    rowsPerPage: 13, rowGap: 1, infoRowGap: 1, infoTableGap: 1,
    titleFontSize: 20, infoFontSize: 13, bodyFontSize: 13, items: [], updated: '2026-12-19 10:45',
  }
}

/** 已保存模板（customs）合并内置模板：同 id 原地覆盖，其余自定义模板追加在后 */
function mergeLabTemplates(customs: LabTemplate[]): LabTemplate[] {
  const byId = new Map(customs.map((c) => [c.id, c]))
  const builtinIds = new Set(BUILTIN_LAB_TEMPLATES.map((b) => b.id))
  return [
    ...BUILTIN_LAB_TEMPLATES.map((b) => byId.get(b.id) ?? b),
    ...customs.filter((c) => !builtinIds.has(c.id)),
  ]
}

/** 按项目编码重叠度自动匹配模板（镜像 hip-client template-match.autoTemplate） */
function matchLabTemplate(items: { code: string }[], templates: LabTemplate[]): LabTemplate {
  let best = templates[0] ?? BUILTIN_LAB_TEMPLATES[0]
  let bestScore = -1
  for (const t of templates) {
    const codes = new Set(t.items)
    let score = 0
    for (const it of items) if (codes.has(it.code)) score += 1
    if (score > bestScore) {
      bestScore = score
      best = t
    }
  }
  return best
}

// ---------- 主入口 ----------

type LisView = 'linked' | 'manual' | 'history' | 'templates' | 'loinc'

const NAV_GROUPS: HipNavGroup[] = [
  {
    label: 'LIS 工作台',
    items: [
      { key: 'linked', label: '关联报告', icon: <IconLink size={15} /> },
      { key: 'manual', label: '手工登记', icon: <IconClipboardList size={15} /> },
      { key: 'history', label: '历史', icon: <IconHistory size={15} /> },
      { key: 'templates', label: '模板编辑', icon: <IconTemplate size={15} /> },
      { key: 'loinc', label: '项目字典', icon: <IconDatabase size={15} /> },
    ],
  },
]

export default function LisPreview() {
  const [nav, setNav] = useState<LisView>('linked')
  const [pending, setPending] = useState<LisReport[]>(INITIAL_PENDING)
  const [fields, setFields] = useState<FieldDef[]>(INITIAL_FIELDS)
  // 打印模板：customs 存「已覆盖的内置模板 + 自定义模板」，与内置模板合并后供登记 / 预览 / 打印共用
  const [labCustoms, setLabCustoms] = useState<LabTemplate[]>([])
  const labTemplates = useMemo(() => mergeLabTemplates(labCustoms), [labCustoms])
  const [toast, showToast] = useHipToast()

  return (
    <HipShell
      workbench="临床 · LIS 工作台"
      groups={NAV_GROUPS}
      active={nav}
      onSelect={(k) => setNav(k as LisView)}
      user={CURRENT_USER}
      toast={toast}
    >
      {nav === 'linked' && (
        <LinkedView
          reports={pending}
          fields={fields}
          templates={labTemplates}
          onLinked={(key) => setPending((prev) => prev.filter((r) => r.key !== key))}
          onDelete={(key) => {
            setPending((prev) => prev.filter((r) => r.key !== key))
            showToast(`已删除报告：${key} 及其明细不可恢复。`)
          }}
          showToast={showToast}
        />
      )}
      {nav === 'manual' && <ManualView fields={fields} templates={labTemplates} showToast={showToast} />}
      {nav === 'history' && <HistoryView showToast={showToast} />}
      {nav === 'templates' && (
        <ReportTemplatesView
          fields={fields}
          templates={labTemplates}
          customs={labCustoms}
          setCustoms={setLabCustoms}
          onOpenDictionary={() => setNav('loinc')}
          showToast={showToast}
        />
      )}
      {nav === 'loinc' && <LoincView fields={fields} setFields={setFields} showToast={showToast} />}
    </HipShell>
  )
}

// ---------- 检验报告单纸张（A5 横向 210×148mm；关联预览 / 手工预览 / 模板编辑预览共用） ----------
// 镜像 hip-client src/app/lis/print/paper.tsx + template-render.tsx：
// 纸面 210×148mm、5mm 内边距、白纸黑字；标题 → 表头变量格 → 明细表（双栏 / 单栏，按 rowsPerPage 补齐空行）→ 免责声明电话行 → 表尾变量格；水印压在内容之上。

interface LabPrintItem {
  code: string
  name: string
  en: string
  unit: string
  ref: string
  result: string
  hint: string
}

/** 模板项 = 字典固定定义（名称 / 缩写 / 单位 / 参考值）+ 按编码映射到的结果 */
function resolveLabItems(template: LabTemplate, items: ResultItem[], map: Record<string, FieldDef>): LabPrintItem[] {
  const byCode = new Map(items.map((it) => [it.code, it]))
  return template.items.map((code) => {
    const def = map[code] ?? INITIAL_FIELDS.find((f) => f.code === code)
    const it = byCode.get(code)
    return {
      code,
      name: it?.name ?? def?.name ?? code,
      en: def?.abbr ?? '',
      unit: it?.unit ?? def?.unit ?? '',
      ref: it?.ref ?? def?.ref ?? '',
      result: it?.result ?? '',
      hint: it?.flag ?? '',
    }
  })
}

/** 按每页行数分页：单栏一页 rowsPerPage 行，双栏一页 rowsPerPage×2 行；无项目也保底一页 */
function chunkLabPages(items: LabPrintItem[], per: number, layout: LabLayout): LabPrintItem[][] {
  const size = Math.max(1, layout === 'single' ? per : per * 2)
  const total = Math.max(1, Math.ceil(items.length / size))
  return Array.from({ length: total }, (_, index) => items.slice(index * size, (index + 1) * size))
}

/** 表头 / 表尾变量格：每格宽度固定（mm），值未提供时留空 */
function LabVariableGrid({ cells, variables, style }: { cells: LabCell[]; variables: Record<string, string>; style?: CSSProperties }) {
  return (
    <div className="lis-vgrid" style={style}>
      {cells.map((cell, index) => (
        <div key={`${cell.field}-${index}`} className="lis-vcell" style={{ width: `${cell.width ?? 48}mm` }}>
          <span className="lis-vlabel">{cell.label}</span>
          <span className="lis-vvalue">{variables[cell.field] ?? ''}</span>
        </div>
      ))}
    </div>
  )
}

/** 明细表：列宽按模板 bodyColumns 的 mm 值排 grid；不足 rowsPerPage 用空占位行补齐，保持纸面高度稳定 */
function LabItemsTable({ template, items, tableGap = 0 }: { template: LabTemplate; items: LabPrintItem[]; tableGap?: number }) {
  const per = Math.max(1, template.rowsPerPage || 8)
  const columns = template.bodyColumns
  const hasHintColumn = columns.some((c) => c.field === 'hint')
  const grid: CSSProperties = { gridTemplateColumns: columns.map((c) => `${c.width || 15}mm`).join(' ') }
  const rowGap = template.rowGap ?? 0
  const rowStyle: CSSProperties = rowGap > 0 ? { ...grid, marginTop: `${rowGap}mm` } : grid
  const wrapperStyle: CSSProperties | undefined =
    tableGap > 0 ? { marginTop: `${tableGap}mm`, marginBottom: `${tableGap}mm` } : undefined
  const cellClass = (col: LabColumn) => `lis-icell${col.align ? ` is-${col.align}` : ''}${col.indent ? ' is-indent' : ''}`
  const headRow = (
    <div className="lis-ihead" style={grid}>
      {columns.map((col, index) => (
        <div key={`${col.field}-${index}`} className={cellClass(col)}>
          {col.label}
        </div>
      ))}
    </div>
  )
  const bodyCell = (col: LabColumn, item: LabPrintItem) => {
    if (col.field === 'hint') return item.hint ? <span>{item.hint}</span> : null
    if (col.field === 'result') {
      if (!item.result) return null
      // 模板未配提示列时把 ↑↓ 内联在结果后；配了提示列则由 hint 列单独显示
      return <span>{hasHintColumn || !item.hint ? item.result : `${item.result} ${item.hint}`}</span>
    }
    return <span className="lis-itxt">{item[col.field]}</span>
  }
  const renderRow = (item: LabPrintItem | null, key: string) => (
    <div key={key} className="lis-irow" style={rowStyle}>
      {columns.map((col, index) => (
        <div key={`${col.field}-${index}`} className={cellClass(col)}>
          {item ? bodyCell(col, item) : <span>{'\u00A0'}</span>}
        </div>
      ))}
    </div>
  )
  const rows = (list: LabPrintItem[], prefix: string) => {
    const out: ReactNode[] = list.map((it, index) => renderRow(it, `${it.code}-${prefix}-${index}`))
    for (let i = list.length; i < per; i++) out.push(renderRow(null, `blank-${prefix}-${i}`))
    return out
  }

  if (template.layout === 'single') {
    return (
      <div className="lis-itable" style={wrapperStyle}>
        {headRow}
        {rows(items, 'all')}
      </div>
    )
  }
  return (
    <div className="lis-itable is-dual" style={wrapperStyle}>
      {[items.slice(0, per), items.slice(per, per * 2)].map((list, index) => (
        <div key={index} className="lis-icol">
          {headRow}
          {rows(list, String(index))}
        </div>
      ))}
    </div>
  )
}

/** 水印层压在内容之上（pointer-events-none 不影响交互）：40 段「机构名 + 日期」旋转 -30° 平铺 */
function LabWatermark({ template, children }: { template: LabTemplate; children: ReactNode }) {
  const text = `${template.clinic} ${LAB_TODAY.replaceAll('-', '/')}`
  return (
    <div className="lis-wm">
      <div className="lis-wm-inner">{children}</div>
      <div aria-hidden className="lis-wm-layer">
        <div className="lis-wm-texts" style={{ opacity: template.watermarkOpacity ?? 0.5 }}>
          {Array.from({ length: 40 }, (_, index) => (
            <span key={index}>{text}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** 单页纸面（标题 / 表头信息列 / 明细表 / 电话行 / 表尾信息列）；纸高固定 148mm，内容溢出裁切 */
function LabSheet({ template, variables, items }: { template: LabTemplate; variables: Record<string, string>; items: LabPrintItem[] }) {
  const titleSize = template.titleFontSize ?? 15
  const infoSize = template.infoFontSize ?? 12
  const bodySize = template.bodyFontSize ?? 12
  const infoRowGap = template.infoRowGap ?? 0
  const tableGap = template.infoTableGap ?? 0
  const infoStyle: CSSProperties = { fontSize: `${infoSize}px`, ...(infoRowGap > 0 ? { rowGap: `${infoRowGap}mm` } : {}) }
  const headerStyle: CSSProperties = tableGap > 0 ? { ...infoStyle, marginBottom: `${tableGap}mm` } : infoStyle
  return (
    <div className="lis-sheet" style={{ fontSize: `${bodySize}px`, fontFamily: template.fontFamily || LAB_FONT_FAMILY }}>
      <h1 className="lis-sheet-title" style={{ fontSize: `${titleSize}px` }}>
        {template.title || '报告单标题预览'}
      </h1>
      <LabVariableGrid cells={template.headerCells} variables={variables} style={headerStyle} />
      <LabItemsTable template={template} items={items} tableGap={tableGap} />
      {template.phone.trim() && (
        <p className="lis-sheet-phone" style={infoStyle}>
          本报告仅对送检标本负责！如有疑问请及时与检验科（{template.phone}）联系
        </p>
      )}
      <LabVariableGrid cells={template.footerCells} variables={variables} style={infoStyle} />
    </div>
  )
}

/** 打印 / 预览：按每页行数分页，每页独立水印 */
function LabReportPaper({
  template,
  variables,
  items,
  fields,
}: {
  template: LabTemplate
  variables: Record<string, string>
  items: ResultItem[]
  fields: FieldDef[]
}) {
  const map = fieldMapOf(fields)
  const per = Math.max(1, template.rowsPerPage || 8)
  const resolved = resolveLabItems(template, items, map)
  const pages = chunkLabPages(resolved, per, template.layout)
  return (
    <div className="lis-pages">
      {pages.map((pageItems, index) => {
        const sheet = <LabSheet template={template} variables={variables} items={pageItems} />
        return (
          <div key={index} className={index < pages.length - 1 ? 'lis-pagebreak' : undefined}>
            {template.watermark ? <LabWatermark template={template}>{sheet}</LabWatermark> : sheet}
          </div>
        )
      })}
    </div>
  )
}

/** 模板编辑实时预览的示例变量（让表头 / 表尾格有内容，间距调整所见即所得） */
function labPreviewVariables(template: LabTemplate): Record<string, string> {
  const urine = template.items.some((code) => URINE_CODES.includes(code))
  return {
    patient_name: '张示例', sex: '男', age: '45岁', apply_department: '全科门诊', visit_id: 'MZ20260001',
    bed_no: '12', apply_id: 'JY20260001', sample_id: 'BB0001', patient_type: '门诊',
    sample_source: urine ? '尿液' : '静脉血', collect_time: `${LAB_TODAY} 08:30`,
    sending_device: urine ? '尿液分析仪' : '血细胞分析仪',
    apply_doctor: '王医生', collector: '李检验', review_doctor: '陈复核',
    apply_time: `${LAB_TODAY} 08:00`, observed_time: `${LAB_TODAY} 09:00`, report_time: `${LAB_TODAY} 09:30`,
  }
}

/** 模板编辑实时预览的示例结果：枚举取首项，数值取参考范围中点，空参考留空 */
function labPreviewItems(template: LabTemplate, map: Record<string, FieldDef>): ResultItem[] {
  return template.items.map((code) => {
    const d = map[code]
    if (!d) return { code, name: code, result: '', unit: '', ref: '' }
    let result = ''
    if (d.type === '枚举') {
      result = d.options?.[0] ?? ''
    } else {
      const nums = d.ref.match(/[\d.]+/g) ?? []
      const lowText = nums[0]
      const highText = nums[1]
      if (lowText !== undefined && highText !== undefined) {
        const low = parseFloat(lowText)
        const high = parseFloat(highText)
        const decimals = Math.max((lowText.split('.')[1] ?? '').length, (highText.split('.')[1] ?? '').length)
        result = ((low + high) / 2).toFixed(decimals)
      }
    }
    return { code, name: d.name, result, unit: d.unit, ref: d.ref, flag: calcFlag(d, result) }
  })
}

/** A5 纸面宽 210mm ≈ 794px（@96dpi）；按容器宽度算「适应宽度」缩放（30%–100%，5% 取整） */
function fitLabZoom(containerWidth: number): number {
  if (!containerWidth) return 100
  const raw = ((containerWidth - 32) / 794) * 100
  return Math.max(30, Math.min(100, Math.round(raw / 5) * 5))
}

// ---------- 关联报告 ----------

interface AppliedFilter {
  key: string
  sample: string
  device: string
}

function LinkedView({
  reports,
  fields,
  templates,
  onLinked,
  onDelete,
  showToast,
}: {
  reports: LisReport[]
  fields: FieldDef[]
  templates: LabTemplate[]
  onLinked: (key: string) => void
  onDelete: (key: string) => void
  showToast: (text: string) => void
}) {
  const [draft, setDraft] = useState<AppliedFilter>({ key: '', sample: '', device: '全部设备' })
  const [applied, setApplied] = useState<AppliedFilter>({ key: '', sample: '', device: '全部设备' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [linkTarget, setLinkTarget] = useState<LisReport | null>(null)
  const [detailTarget, setDetailTarget] = useState<LisReport | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LisReport | null>(null)
  const [linkedPreview, setLinkedPreview] = useState<{ report: LisReport; patient: string; sex: string; age: string; source: '门诊' | '体检' } | null>(null)

  const devices = useMemo(() => ['全部设备', ...Array.from(new Set(reports.map((r) => r.device)))], [reports])

  const filtered = reports.filter((r) => {
    if (applied.key.trim() && !r.key.toLowerCase().includes(applied.key.trim().toLowerCase())) return false
    if (applied.sample.trim() && !r.sample.includes(applied.sample.trim())) return false
    if (applied.device !== '全部设备' && r.device !== applied.device) return false
    return true
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safe = Math.min(page, totalPages)
  const pageRows = filtered.slice((safe - 1) * pageSize, safe * pageSize)

  const doQuery = () => {
    setApplied(draft)
    setPage(1)
    showToast('已按条件查询待关联报告（演示）')
  }
  const doReset = () => {
    const empty = { key: '', sample: '', device: '全部设备' }
    setDraft(empty)
    setApplied(empty)
    setPage(1)
  }

  return (
    <>
      <HipHead
        title="关联报告"
        sub="临床 · LIS 工作台 · 仪器上传后尚未关联患者的检验报告；点「关联」从门诊医嘱或体检登记中选患者，关联后弹出报告单可预览 / 打印。关联成功即从本列表移除。"
        icon={<IconLink size={18} />}
      />
      <div className="hip-filter">
        <label className="hip-field" style={{ width: 200 }}>
          <span>报告编号</span>
          <input className="hip-input" value={draft.key} onChange={(e) => setDraft({ ...draft, key: e.target.value })} placeholder="输入报告编号关键字" />
        </label>
        <label className="hip-field" style={{ width: 110 }}>
          <span>样本号</span>
          <input className="hip-input" value={draft.sample} onChange={(e) => setDraft({ ...draft, sample: e.target.value })} placeholder="如 0101" />
        </label>
        <label className="hip-field" style={{ width: 150 }}>
          <span>设备</span>
          <select className="hip-input" value={draft.device} onChange={(e) => setDraft({ ...draft, device: e.target.value })}>
            {devices.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <button type="button" className="hip-btn" onClick={doQuery}>
          <IconSearch size={14} />
          查询
        </button>
        <button type="button" className="hip-btn ghost" onClick={doReset}>重置</button>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">待关联 {reports.length} 份</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th>报告编号</th>
              <th style={{ width: 122 }}>设备</th>
              <th style={{ width: 66 }}>样本号</th>
              <th style={{ width: 128 }}>类别</th>
              <th style={{ width: 138 }}>检验时间</th>
              <th style={{ width: 150 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <HipEmptyRow colSpan={6}>
                {reports.length === 0 ? '没有待关联的检验报告；新上传的仪器报告会出现在这里。' : '没有符合查询条件的报告。'}
              </HipEmptyRow>
            )}
            {pageRows.map((r) => (
              <tr key={r.key}>
                <td className="hip-mono">{r.key}</td>
                <td>{r.device}</td>
                <td className="hip-num">{r.sample}</td>
                <td>{r.category}</td>
                <td className="hip-num">{r.time}</td>
                <td>
                  <div className="hip-rowact">
                    <button type="button" className="hip-linkbtn" onClick={() => setLinkTarget(r)}>
                      <IconLink size={13} />
                      关联
                    </button>
                    <button type="button" className="hip-linkbtn subtle" onClick={() => setDetailTarget(r)}>
                      明细
                    </button>
                    <button type="button" className="hip-linkbtn danger" onClick={() => setDeleteTarget(r)}>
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
      <HipPager
        page={safe}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${filtered.length} 份待关联报告`}
        onPage={setPage}
        onSize={(n) => { setPageSize(n); setPage(1) }}
      />

      {linkTarget && (
        <LinkPatientModal
          report={linkTarget}
          onClose={() => setLinkTarget(null)}
          onPick={(p) => {
            const report = linkTarget
            onLinked(report.key)
            setLinkTarget(null)
            setLinkedPreview({ report, patient: p.name, sex: p.sex, age: `${p.age} 岁`, source: p.source })
            showToast(`关联成功：${report.key} 已关联到 ${p.name}（${p.source}）。`)
          }}
        />
      )}

      {detailTarget && (
        <HipModal title={`报告明细 · ${detailTarget.key}`} onClose={() => setDetailTarget(null)} width={640}>
          <div className="hip-modal-body">
            <div className="lis-detail-meta">
              <span>设备：{detailTarget.device}</span>
              <span>样本号：{detailTarget.sample}</span>
              <span>类别：{detailTarget.category}</span>
              <span>检验时间：{detailTarget.time}</span>
            </div>
            <div className="hip-tablewrap">
              <table className="hip-table">
                <thead>
                  <tr>
                    <th>项目</th>
                    <th style={{ width: 86 }}>结果</th>
                    <th style={{ width: 52 }}>提示</th>
                    <th style={{ width: 84 }}>单位</th>
                    <th style={{ width: 116 }}>参考范围</th>
                  </tr>
                </thead>
                <tbody>
                  {detailTarget.items.map((it) => (
                    <tr key={it.code}>
                      <td>{it.name}</td>
                      <td className="hip-num">{it.result || '—'}</td>
                      <td>{it.flag ? <span className="lis-flag">{it.flag}</span> : '—'}</td>
                      <td>{it.unit || '—'}</td>
                      <td>{it.ref || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setDetailTarget(null)}>关闭</button>
            </div>
          </div>
        </HipModal>
      )}

      {deleteTarget && (
        <HipModal title="删除报告" onClose={() => setDeleteTarget(null)} width={420}>
          <div className="hip-modal-body">
            <p className="hip-p">将删除报告 {deleteTarget.key} 及其明细，不可恢复。</p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setDeleteTarget(null)}>取消</button>
              <button
                type="button"
                className="hip-btn danger"
                onClick={() => {
                  onDelete(deleteTarget.key)
                  setDeleteTarget(null)
                }}
              >
                确认删除
              </button>
            </div>
          </div>
        </HipModal>
      )}

      {linkedPreview && (() => {
        const isUrine = linkedPreview.report.category.includes('尿')
        const isBio = linkedPreview.report.category.includes('生化')
        const paperTpl = matchLabTemplate(linkedPreview.report.items, templates)
        const variables: Record<string, string> = {
          patient_name: linkedPreview.patient,
          sex: linkedPreview.sex,
          age: linkedPreview.age,
          apply_department: linkedPreview.source === '体检' ? '体检中心' : '门诊',
          apply_id: linkedPreview.report.sample,
          visit_id: '',
          sample_id: linkedPreview.report.sample,
          sample_source: isUrine ? '中段尿' : isBio ? '血清' : '静脉血',
          patient_type: linkedPreview.source,
          bed_no: '',
          collect_time: linkedPreview.report.time,
          sending_device: linkedPreview.report.device,
          apply_doctor: '—',
          collector: CURRENT_USER.name,
          review_doctor: CURRENT_USER.name,
          apply_time: '',
          observed_time: linkedPreview.report.time,
          report_time: linkedPreview.report.time,
        }
        return (
          <HipModal title={`LIS 报告单 · ${linkedPreview.patient}`} onClose={() => setLinkedPreview(null)} width={860}>
            <div className="lis-paperwrap">
              <LabReportPaper template={paperTpl} variables={variables} items={linkedPreview.report.items} fields={fields} />
            </div>
            <div className="hip-modal-foot" style={{ padding: '0 4px 4px' }}>
              <span className="hip-dim" style={{ marginRight: 'auto' }}>模板：{paperTpl.name} · A5 横向 210×148mm</span>
              <button type="button" className="hip-btn ghost" onClick={() => setLinkedPreview(null)}>关闭</button>
              <button
                type="button"
                className="hip-btn"
                onClick={() => {
                  showToast(`打印任务已发送：${linkedPreview.patient} 的检验报告单 · A5 横向（演示）`)
                  setLinkedPreview(null)
                }}
              >
                <IconPrinter size={14} />
                打印报告
              </button>
            </div>
          </HipModal>
        )
      })()}
    </>
  )
}

function LinkPatientModal({
  report,
  onClose,
  onPick,
}: {
  report: LisReport
  onClose: () => void
  onPick: (p: { name: string; sex: string; age: number; source: '门诊' | '体检' }) => void
}) {
  const [tab, setTab] = useState<'his' | 'exam'>('his')
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')

  const hisRows = HIS_QUEUE.filter((p) => !query.trim() || p.name.includes(query.trim()))
  const examRows = EXAM_QUEUE.filter((p) => !query.trim() || p.name.includes(query.trim()))

  return (
    <HipModal title={`关联患者 · ${report.key}`} onClose={onClose} width={680}>
      <div className="hip-modal-body">
        <div className="lis-linkbar">
          <div className="hip-seg" role="group" aria-label="患者来源">
            <button type="button" className={tab === 'his' ? 'is-on' : ''} onClick={() => { setTab('his'); setQuery('') }}>门诊医嘱</button>
            <button type="button" className={tab === 'exam' ? 'is-on' : ''} onClick={() => { setTab('exam'); setQuery('') }}>体检登记</button>
          </div>
          <label className="hip-search">
            <IconSearch size={14} />
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="输入姓名" aria-label="按姓名查询患者" />
          </label>
          <button type="button" className="hip-btn ghost" onClick={() => setQuery(keyword)}>查询</button>
        </div>
        <p className="lis-linkhint">
          {tab === 'his'
            ? 'HIS 中未执行检验的医嘱（近 3 天）；选择患者后把报告关联到该医嘱。'
            : '已登记体检的未关联人员；选择后把报告关联到其体检档案。'}
        </p>
        <div className="hip-tablewrap">
          {tab === 'his' ? (
            <table className="hip-table">
              <thead>
                <tr>
                  <th style={{ width: 76 }}>姓名</th>
                  <th style={{ width: 46 }}>性别</th>
                  <th style={{ width: 50 }}>年龄</th>
                  <th>开单项目</th>
                  <th style={{ width: 92 }}>申请科室</th>
                  <th style={{ width: 118 }}>申请日期</th>
                  <th style={{ width: 64 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {hisRows.length === 0 && <HipEmptyRow colSpan={7}>没有匹配的门诊医嘱</HipEmptyRow>}
                {hisRows.map((p) => (
                  <tr key={p.id}>
                    <td><strong className="hip-name">{p.name}</strong></td>
                    <td>{p.sex}</td>
                    <td>{p.age}</td>
                    <td>{p.item}</td>
                    <td>{p.dept}</td>
                    <td className="hip-num">{p.date}</td>
                    <td>
                      <button type="button" className="hip-btn sm" onClick={() => onPick({ name: p.name, sex: p.sex, age: p.age, source: '门诊' })}>选择</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="hip-table">
              <thead>
                <tr>
                  <th style={{ width: 76 }}>姓名</th>
                  <th style={{ width: 46 }}>性别</th>
                  <th style={{ width: 50 }}>年龄</th>
                  <th style={{ width: 104 }}>体检日期</th>
                  <th>所属区域</th>
                  <th style={{ width: 96 }}>已有检验报告</th>
                  <th style={{ width: 64 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {examRows.length === 0 && <HipEmptyRow colSpan={7}>没有匹配的体检登记人员</HipEmptyRow>}
                {examRows.map((p) => (
                  <tr key={p.id}>
                    <td><strong className="hip-name">{p.name}</strong></td>
                    <td>{p.sex}</td>
                    <td>{p.age}</td>
                    <td className="hip-num">{p.date}</td>
                    <td>{p.region}</td>
                    <td>{p.reports > 0 ? `${p.reports} 份` : '—'}</td>
                    <td>
                      <button type="button" className="hip-btn sm" onClick={() => onPick({ name: p.name, sex: p.sex, age: p.age, source: '体检' })}>选择</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="hip-modal-foot">
          <button type="button" className="hip-btn ghost" onClick={onClose}>取消</button>
        </div>
      </div>
    </HipModal>
  )
}

// ---------- 手工登记 ----------

interface ManualPatient {
  name: string
  sex: '男' | '女'
  age: string
  dept: string
  visitNo: string
  patientType: '门诊' | '住院' | '体检'
  sampleNo: string
}

const EMPTY_PATIENT: ManualPatient = { name: '', sex: '男', age: '', dept: '', visitNo: '', patientType: '门诊', sampleNo: '0007' }

function ManualView({ fields, templates, showToast }: { fields: FieldDef[]; templates: LabTemplate[]; showToast: (text: string) => void }) {
  const [tplId, setTplId] = useState<ManualTemplateId>('urine')
  const tpl = MANUAL_TEMPLATES.find((t) => t.id === tplId) ?? MANUAL_TEMPLATES[0]
  const map = useMemo(() => fieldMapOf(fields), [fields])
  const [patient, setPatient] = useState<ManualPatient>(EMPTY_PATIENT)
  // 初始模板是尿常规，默认结果须与所选模板一致（否则首次进入所有结果为空）
  const [results, setResults] = useState<Record<string, string>>({ ...(MANUAL_TEMPLATES.find((t) => t.id === 'urine') ?? MANUAL_TEMPLATES[0]).defaults })
  const [doctors, setDoctors] = useState({ applyDoctor: '', testDoctor: CURRENT_USER.name, reviewDoctor: CURRENT_USER.name, applyTime: '2026-12-19 10:30', testTime: '2026-12-19 10:34', reportTime: '2026-12-19 10:41' })
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [fill, setFill] = useState<'his' | 'exam' | null>(null)

  const pickTemplate = (id: ManualTemplateId) => {
    const next = MANUAL_TEMPLATES.find((t) => t.id === id)
    if (!next) return
    setTplId(id)
    setResults({ ...next.defaults })
    setMode('edit')
  }

  const items: ResultItem[] = tpl.codes.map((code) => {
    const d = map[code] ?? INITIAL_FIELDS.find((f) => f.code === code)
    const result = d ? results[d.abbr] ?? '' : ''
    return d
      ? { code, name: d.name, result, unit: d.unit, ref: d.ref, flag: calcFlag(d, result) }
      : { code, name: code, result: '', unit: '', ref: '' }
  })

  const filledCount = items.filter((it) => it.result.trim() !== '').length

  const toPreview = () => {
    if (!patient.name.trim()) {
      showToast('请先填写患者姓名，或用「从 HIS 医嘱填充 / 从体检名单导入」带入患者。')
      return
    }
    if (filledCount === 0) {
      showToast('至少填写一项检验结果后再预览。')
      return
    }
    setMode('preview')
  }

  const submit = () => {
    const sample = patient.sampleNo.trim() || '0007'
    showToast(`提交成功：报告 MANUAL_${sample}_20261219103500 已保存到 LIS，样本号 ${sample}。`)
    setPatient(EMPTY_PATIENT)
    setResults({ ...tpl.defaults })
    setDoctors((prev) => ({ ...prev, applyDoctor: '' }))
    setMode('edit')
  }

  const paperTpl = matchLabTemplate(items, templates)
  const paperVariables: Record<string, string> = {
    patient_name: patient.name,
    sex: patient.sex,
    age: patient.age ? `${patient.age} 岁` : '',
    apply_department: patient.dept,
    apply_id: patient.visitNo || '—',
    visit_id: patient.visitNo || '',
    sample_id: patient.sampleNo || '—',
    sample_source: tpl.specimen,
    patient_type: patient.patientType,
    bed_no: '',
    collect_time: doctors.testTime || '',
    sending_device: tpl.device,
    apply_doctor: doctors.applyDoctor || '—',
    collector: doctors.testDoctor || '—',
    review_doctor: doctors.reviewDoctor || '—',
    apply_time: doctors.applyTime || '—',
    observed_time: doctors.testTime || '—',
    report_time: doctors.reportTime || '—',
  }
  const paper = <LabReportPaper template={paperTpl} variables={paperVariables} items={items} fields={fields} />

  if (mode === 'preview') {
    return (
      <>
        <div className="pacs-editor-top">
          <div className="pacs-editor-title">
            <h4>手工登记 / 报告预览</h4>
            <HipChip tone="info">{tpl.label}</HipChip>
            <span className="hip-dim">{patient.name || '未填写姓名'} · {items.length} 项结果 · 模板 {paperTpl.name}（A5 横向）</span>
          </div>
          <div className="hip-toolbar">
            <button type="button" className="hip-btn ghost" onClick={() => setMode('edit')}>
              <IconArrowLeft size={14} />
              返回修改
            </button>
            <button type="button" className="hip-btn ghost" onClick={() => showToast(`打印任务已发送：${patient.name || '手工登记'} 的${paperTpl.title || tpl.reportTitle} · A5 横向（演示）`)}>
              <IconPrinter size={14} />
              打印
            </button>
            <button type="button" className="hip-btn" onClick={submit}>提交</button>
          </div>
        </div>
        <div className="lis-previewwrap">{paper}</div>
      </>
    )
  }

  return (
    <>
      <HipHead
        title="手工登记"
        sub="临床 · LIS 工作台 · 仪器无法直传或补录时手工填写：选模板（尿常规 / 血常规 / 生化）→ 填患者与结果（超参考范围自动提示 ↑↓）→ 预览 → 打印 / 提交。"
        icon={<IconClipboardList size={18} />}
      />
      <div className="hip-toolbar">
        <label className="hip-field" style={{ width: 140 }}>
          <span>报告模板</span>
          <select className="hip-input" value={tplId} onChange={(e) => pickTemplate(e.target.value as ManualTemplateId)}>
            {MANUAL_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </label>
        <span className="hip-toolbar-spacer" />
        <button type="button" className="hip-btn ghost" onClick={() => setFill('his')}>
          <IconClipboardList size={14} />
          从 HIS 医嘱填充
        </button>
        <button type="button" className="hip-btn ghost" onClick={() => setFill('exam')}>
          <IconDatabase size={14} />
          从体检名单导入
        </button>
        <button type="button" className="hip-btn ghost" onClick={() => { setPatient(EMPTY_PATIENT); setResults({ ...tpl.defaults }); showToast('已清空手工登记表单') }}>
          <IconRefresh size={14} />
          清空
        </button>
        <button type="button" className="hip-btn" onClick={toPreview}>
          <IconPrinter size={14} />
          预览
        </button>
      </div>

      <div className="lis-formcard">
        <div className="lis-formgrid cols4">
          <label className="hip-field">
            <span>姓名 <i>*</i></span>
            <input className="hip-input" value={patient.name} onChange={(e) => setPatient({ ...patient, name: e.target.value })} placeholder="患者姓名" />
          </label>
          <label className="hip-field">
            <span>性别</span>
            <select className="hip-input" value={patient.sex} onChange={(e) => setPatient({ ...patient, sex: e.target.value as '男' | '女' })}>
              <option value="男">男</option>
              <option value="女">女</option>
            </select>
          </label>
          <label className="hip-field">
            <span>年龄</span>
            <input className="hip-input" value={patient.age} onChange={(e) => setPatient({ ...patient, age: e.target.value })} placeholder="岁" />
          </label>
          <label className="hip-field">
            <span>科室</span>
            <input className="hip-input" value={patient.dept} onChange={(e) => setPatient({ ...patient, dept: e.target.value })} placeholder="如：内科门诊" />
          </label>
          <label className="hip-field">
            <span>就诊号</span>
            <input className="hip-input" value={patient.visitNo} onChange={(e) => setPatient({ ...patient, visitNo: e.target.value })} placeholder="门诊 / 体检编号" />
          </label>
          <label className="hip-field">
            <span>患者类型</span>
            <select className="hip-input" value={patient.patientType} onChange={(e) => setPatient({ ...patient, patientType: e.target.value as ManualPatient['patientType'] })}>
              <option value="门诊">门诊</option>
              <option value="住院">住院</option>
              <option value="体检">体检</option>
            </select>
          </label>
          <label className="hip-field">
            <span>样本号</span>
            <input className="hip-input" value={patient.sampleNo} onChange={(e) => setPatient({ ...patient, sampleNo: e.target.value })} />
          </label>
          <label className="hip-field">
            <span>标本类型 / 设备</span>
            <input className="hip-input" value={`${tpl.specimen} · ${tpl.device}`} readOnly aria-readonly="true" />
          </label>
        </div>

        <div className="lis-formgrid cols3">
          <label className="hip-field">
            <span>申请医生</span>
            <input className="hip-input" value={doctors.applyDoctor} onChange={(e) => setDoctors({ ...doctors, applyDoctor: e.target.value })} placeholder="开单医生" />
          </label>
          <label className="hip-field">
            <span>检验医生</span>
            <input className="hip-input" value={doctors.testDoctor} onChange={(e) => setDoctors({ ...doctors, testDoctor: e.target.value })} />
          </label>
          <label className="hip-field">
            <span>复核医生</span>
            <input className="hip-input" value={doctors.reviewDoctor} onChange={(e) => setDoctors({ ...doctors, reviewDoctor: e.target.value })} />
          </label>
          <label className="hip-field">
            <span>申请时间</span>
            <input className="hip-input" value={doctors.applyTime} onChange={(e) => setDoctors({ ...doctors, applyTime: e.target.value })} />
          </label>
          <label className="hip-field">
            <span>检验日期</span>
            <input className="hip-input" value={doctors.testTime} onChange={(e) => setDoctors({ ...doctors, testTime: e.target.value })} />
          </label>
          <label className="hip-field">
            <span>报告时间</span>
            <input className="hip-input" value={doctors.reportTime} onChange={(e) => setDoctors({ ...doctors, reportTime: e.target.value })} />
          </label>
        </div>

        <div className="hip-tablewrap">
          <table className="hip-table lis-entry">
            <thead>
              <tr>
                <th>项目</th>
                <th style={{ width: 78 }}>缩写</th>
                <th style={{ width: 190 }}>结果</th>
                <th style={{ width: 48 }}>提示</th>
                <th style={{ width: 82 }}>单位</th>
                <th style={{ width: 128 }}>参考范围</th>
                <th style={{ width: 48 }}>项目代码</th>
              </tr>
            </thead>
            <tbody>
              {tpl.codes.map((code) => {
                const d = map[code]
                if (!d) return null
                const val = results[d.abbr] ?? ''
                const flag = calcFlag(d, val)
                return (
                  <tr key={code}>
                    <td>{d.name}</td>
                    <td className="hip-mono">{d.abbr}</td>
                    <td>
                      {d.type === '枚举' ? (
                        <select className="hip-input sm" value={val} onChange={(e) => setResults({ ...results, [d.abbr]: e.target.value })} aria-label={`${d.name} 结果`}>
                          {(d.options ?? ENUM_OPTIONS).map((o) => (
                            <option key={o} value={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input className="hip-input sm" value={val} onChange={(e) => setResults({ ...results, [d.abbr]: e.target.value })} aria-label={`${d.name} 结果`} />
                      )}
                    </td>
                    <td className={`lis-f${flag ? ' is-abn' : ''}`}>{flag}</td>
                    <td>{d.unit || '—'}</td>
                    <td>{d.ref}</td>
                    <td className="lis-code">{code}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="pacs-hint">提示列为实时推算：数值型超出参考范围自动标 ↑ / ↓，枚举型非「阴性 / 正常」标「异常」；提交后报告写入 LIS 并返回报告编号。</p>
      </div>

      {fill === 'his' && (
        <HipModal title="从 HIS 医嘱填充" onClose={() => setFill(null)} width={680}>
          <div className="hip-modal-body">
            <p className="hip-p">选择一条 HIS 未执行检验医嘱：自动带入患者信息并按开单项目切换报告模板。</p>
            <div className="hip-tablewrap">
              <table className="hip-table">
                <thead>
                  <tr>
                    <th style={{ width: 76 }}>姓名</th>
                    <th style={{ width: 46 }}>性别</th>
                    <th style={{ width: 50 }}>年龄</th>
                    <th>开单项目</th>
                    <th style={{ width: 92 }}>申请科室</th>
                    <th style={{ width: 118 }}>申请日期</th>
                    <th style={{ width: 64 }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {HIS_QUEUE.map((p) => (
                    <tr key={p.id}>
                      <td><strong className="hip-name">{p.name}</strong></td>
                      <td>{p.sex}</td>
                      <td>{p.age}</td>
                      <td>{p.item}</td>
                      <td>{p.dept}</td>
                      <td className="hip-num">{p.date}</td>
                      <td>
                        <button
                          type="button"
                          className="hip-btn sm"
                          onClick={() => {
                            const seq = String(HIS_QUEUE.indexOf(p) + 1).padStart(2, '0')
                            setPatient({ name: p.name, sex: p.sex, age: String(p.age), dept: p.dept, visitNo: `MZ${p.date.slice(0, 10).replaceAll('-', '').slice(4)}${seq}`, patientType: '门诊', sampleNo: seq.padStart(4, '0') })
                            pickTemplate(TEMPLATE_OF_ITEM(p.item))
                            setDoctors({ ...doctors, applyDoctor: '周医生', applyTime: p.date })
                            setFill(null)
                            showToast(`已从 HIS 医嘱填充：${p.name} · ${p.item}（模板：${MANUAL_TEMPLATES.find((t) => t.id === TEMPLATE_OF_ITEM(p.item))?.label}）`)
                          }}
                        >
                          选择
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setFill(null)}>取消</button>
            </div>
          </div>
        </HipModal>
      )}

      {fill === 'exam' && (
        <HipModal title="从体检名单导入" onClose={() => setFill(null)} width={640}>
          <div className="hip-modal-body">
            <p className="hip-p">选择一名体检登记人员：带入姓名 / 性别 / 年龄 / 体检号，患者类型置为「体检」。</p>
            <div className="hip-tablewrap">
              <table className="hip-table">
                <thead>
                  <tr>
                    <th style={{ width: 76 }}>姓名</th>
                    <th style={{ width: 46 }}>性别</th>
                    <th style={{ width: 50 }}>年龄</th>
                    <th style={{ width: 104 }}>体检日期</th>
                    <th>所属区域</th>
                    <th style={{ width: 96 }}>已有检验报告</th>
                    <th style={{ width: 64 }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {EXAM_QUEUE.map((p) => (
                    <tr key={p.id}>
                      <td><strong className="hip-name">{p.name}</strong></td>
                      <td>{p.sex}</td>
                      <td>{p.age}</td>
                      <td className="hip-num">{p.date}</td>
                      <td>{p.region}</td>
                      <td>{p.reports > 0 ? `${p.reports} 份` : '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="hip-btn sm"
                          onClick={() => {
                            const seq = String(EXAM_QUEUE.indexOf(p) + 1).padStart(2, '0')
                            setPatient({ name: p.name, sex: p.sex, age: String(p.age), dept: '体检中心', visitNo: `TJ${p.date.replaceAll('-', '')}${seq}`, patientType: '体检', sampleNo: seq.padStart(4, '0') })
                            setDoctors({ ...doctors, applyDoctor: '体检中心', applyTime: `${p.date} 08:30` })
                            setFill(null)
                            showToast(`已从体检名单导入：${p.name}（${p.region}）`)
                          }}
                        >
                          选择
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setFill(null)}>取消</button>
            </div>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------- 历史 ----------

function HistoryView({ showToast }: { showToast: (text: string) => void }) {
  const [keyword, setKeyword] = useState('')
  const [detail, setDetail] = useState<HistoryPatient | null>(null)
  const rows = HISTORY_PATIENTS.filter((p) => !keyword.trim() || p.name.includes(keyword.trim()))

  return (
    <>
      <HipHead
        title="历史报告"
        sub="临床 · LIS 工作台 · 已关联患者的历史检验报告按人归集：点「查看历史」按日期倒序查看历次报告与逐项结果，可补打报告单。"
        icon={<IconHistory size={18} />}
      />
      <div className="hip-filter">
        <label className="hip-field" style={{ width: 220 }}>
          <span>患者姓名</span>
          <input className="hip-input" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="输入姓名筛选" />
        </label>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">共 {rows.length} 人</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 96 }}>姓名</th>
              <th style={{ width: 56 }}>性别</th>
              <th style={{ width: 60 }}>年龄</th>
              <th style={{ width: 120 }}>最近就诊</th>
              <th style={{ width: 100 }}>报告数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <HipEmptyRow colSpan={6}>没有匹配的患者</HipEmptyRow>}
            {rows.map((p) => (
              <tr key={p.id}>
                <td><strong className="hip-name">{p.name}</strong></td>
                <td>{p.sex}</td>
                <td>{p.age} 岁</td>
                <td className="hip-num">{p.lastVisit}</td>
                <td>{p.reports.length} 份</td>
                <td>
                  <button type="button" className="hip-linkbtn" onClick={() => setDetail(p)}>
                    <IconHistory size={13} />
                    查看历史
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <HipModal title={`历史报告 · ${detail.name}`} onClose={() => setDetail(null)} width={740}>
          <div className="hip-modal-body">
            <div className="lis-detail-meta">
              <span>{detail.sex}</span>
              <span>{detail.age} 岁</span>
              <span>最近就诊：{detail.lastVisit}</span>
              <span>共 {detail.reports.length} 份报告</span>
            </div>
            <div className="lis-history-list">
              {detail.reports.map((rep) => (
                <div key={rep.id} className="lis-history-card">
                  <div className="lis-history-head">
                    <div>
                      <strong>{rep.date}</strong>
                      <HipChip tone={rep.source === '体检' ? 'info' : 'mute'}>{rep.source}</HipChip>
                      <span className="hip-dim">{rep.device} · {rep.reportKey}</span>
                    </div>
                    <button type="button" className="hip-btn ghost sm" onClick={() => showToast(`已发送到打印机（演示）：补打报告 ${rep.reportKey}`)}>
                      <IconPrinter size={13} />
                      补打
                    </button>
                  </div>
                  <div className="hip-tablewrap">
                    <table className="hip-table lis-history-table">
                      <thead>
                        <tr>
                          <th>项目</th>
                          <th style={{ width: 78 }}>结果</th>
                          <th style={{ width: 44 }}>提示</th>
                          <th style={{ width: 72 }}>单位</th>
                          <th style={{ width: 104 }}>参考范围</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.items.map((it) => (
                          <tr key={it.code}>
                            <td>{it.name}</td>
                            <td className="hip-num">{it.result}</td>
                            <td className={`lis-f${it.flag ? ' is-abn' : ''}`}>{it.flag || ''}</td>
                            <td>{it.unit || '—'}</td>
                            <td>{it.ref}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setDetail(null)}>关闭</button>
            </div>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------- 模板编辑 ----------

type LabTab = 'templates' | 'basic' | 'cells' | 'items' | 'columns'

const LAB_TABS: { key: LabTab; label: string }[] = [
  { key: 'templates', label: '模板' },
  { key: 'basic', label: '基本信息' },
  { key: 'cells', label: '信息列' },
  { key: 'items', label: '项目' },
  { key: 'columns', label: '明细列' },
]

function LabSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (next: number) => void
}) {
  return (
    <label className="hip-field lis-slider">
      <span>
        {label}
        <b>{value}{unit}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

/** 表头 / 表尾信息列面板：每格一张卡片，可改显示文字、数据字段与宽度（mm） */
function LabCellsPanel({ title, cells, onChange }: { title: string; cells: LabCell[]; onChange: (next: LabCell[]) => void }) {
  const update = (index: number, p: Partial<LabCell>) => onChange(cells.map((c, i) => (i === index ? { ...c, ...p } : c)))
  return (
    <div className="lis-subpanel">
      <div className="lis-subhead">
        <h4>{title} · {cells.length} 项</h4>
        <button
          type="button"
          className="hip-btn ghost sm"
          onClick={() => onChange([...cells, { label: '新一项:', field: `custom_${Date.now() % 100000}`, width: 48 }])}
        >
          <IconPlus size={13} />
          添加一项
        </button>
      </div>
      <div className="lis-cardlist">
        {cells.map((cell, index) => (
          <div key={`${cell.field}-${index}`} className="lis-cellcard">
            <div className="lis-cellrow">
              <label className="hip-field">
                <span>显示文字</span>
                <input className="hip-input" value={cell.label} onChange={(e) => update(index, { label: e.target.value })} />
              </label>
              <button type="button" className="hip-linkbtn danger lis-cell-del" onClick={() => onChange(cells.filter((_, i) => i !== index))}>
                <IconTrash size={13} />
                删除
              </button>
            </div>
            <div className="lis-cellrow">
              <label className="hip-field">
                <span>数据字段</span>
                <input className="hip-input" list="lis-var-keys" value={cell.field} placeholder="如 patient_name" onChange={(e) => update(index, { field: e.target.value })} />
              </label>
              <label className="hip-field lis-w70">
                <span>宽度（mm）</span>
                <input
                  className="hip-input"
                  inputMode="decimal"
                  value={String(cell.width ?? 48)}
                  onChange={(e) => update(index, { width: Number(e.target.value) || 48 })}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 模板编辑（镜像 hip-client template-editor）：左侧页签调整模板，右侧实时预览（A5 横向纸面，可缩放） */
function ReportTemplatesView({
  fields,
  templates,
  customs,
  setCustoms,
  onOpenDictionary,
  showToast,
}: {
  fields: FieldDef[]
  templates: LabTemplate[]
  customs: LabTemplate[]
  setCustoms: (updater: (prev: LabTemplate[]) => LabTemplate[]) => void
  onOpenDictionary: () => void
  showToast: (text: string) => void
}) {
  const [editing, setEditing] = useState<LabTemplate>(() => cloneLabTemplate(templates[0] ?? BUILTIN_LAB_TEMPLATES[0]))
  const [tab, setTab] = useState<LabTab>('templates')
  const [addCode, setAddCode] = useState('')
  const [zoom, setZoom] = useState(100)
  const [fitDone, setFitDone] = useState(false)
  const [overflow, setOverflow] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)
  const map = useMemo(() => fieldMapOf(fields), [fields])

  // 首次进入按画布宽度自适应缩放（A5 纸宽 210mm ≈ 794px）
  useEffect(() => {
    if (fitDone) return
    const el = canvasRef.current
    if (!el || !el.clientWidth) return
    setZoom(fitLabZoom(el.clientWidth))
    setFitDone(true)
  }, [fitDone])

  // 纸高固定 148mm，内容超出时提示会被裁切
  useEffect(() => {
    const sheet = canvasRef.current?.querySelector<HTMLElement>('.lis-sheet')
    setOverflow(Boolean(sheet && sheet.scrollHeight > sheet.clientHeight + 1))
  }, [editing, zoom, fields])

  const isBuiltin = (id: string) => BUILTIN_LAB_TEMPLATES.some((b) => b.id === id)
  const isOverridden = (id: string) => isBuiltin(id) && customs.some((c) => c.id === id)
  const isSavedCustom = (id: string) => !isBuiltin(id) && customs.some((c) => c.id === id)
  const isNew = !templates.some((t) => t.id === editing.id)

  const previewTpl: LabTemplate = { ...editing, title: editing.title || '报告单标题预览' }
  const previewVars = labPreviewVariables(editing)
  const previewItems = useMemo(() => labPreviewItems(editing, map), [editing, map])

  const patch = (p: Partial<LabTemplate>) => setEditing((prev) => ({ ...prev, ...p }))
  const pickTemplate = (t: LabTemplate) => {
    setEditing(cloneLabTemplate(t))
    setAddCode('')
  }
  const newTemplate = () => {
    setEditing(emptyLabTemplate())
    setAddCode('')
    setTab('basic')
  }
  const saveTemplate = () => {
    if (!editing.name.trim() || !editing.title.trim()) {
      showToast('名称和标题不能为空：请填写模板名称与报告单标题。')
      return
    }
    if (editing.items.length === 0) {
      showToast('模板至少保留一个检验项目：请在「项目」页签添加。')
      return
    }
    const next: LabTemplate = { ...cloneLabTemplate(editing), updated: '2026-12-19 10:45' }
    setCustoms((prev) => (prev.some((c) => c.id === next.id) ? prev.map((c) => (c.id === next.id ? next : c)) : [...prev, next]))
    setEditing(cloneLabTemplate(next))
    showToast(`模板已保存：${next.name}`)
  }
  const deleteTemplate = (t: LabTemplate) => {
    const restored = isOverridden(t.id)
    const nextCustoms = customs.filter((c) => c.id !== t.id)
    setCustoms(() => nextCustoms)
    if (editing.id === t.id) setEditing(cloneLabTemplate(mergeLabTemplates(nextCustoms)[0]))
    showToast(restored ? `已恢复内置模板：${t.name}` : `已删除：${t.name}`)
  }
  const moveItem = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= editing.items.length) return
    const next = [...editing.items]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    patch({ items: next })
  }
  const moveColumn = (index: number, target: number) => {
    if (target === index || target < 0 || target >= editing.bodyColumns.length) return
    const next = [...editing.bodyColumns]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    patch({ bodyColumns: next })
  }

  return (
    <>
      <HipHead
        title="模板编辑"
        sub="临床 · LIS 工作台 · 检验报告单按 A5 横向（210×148mm）排版：左侧页签调整模板，右侧实时预览占满剩余视野；信息列、明细列、项目列表与间距改动即时可见，登记与打印按模板渲染。"
        icon={<IconTemplate size={18} />}
      />
      <datalist id="lis-var-keys">
        {LAB_VARIABLE_KEYS.map((v) => (
          <option key={v.key} value={v.key}>{v.label}</option>
        ))}
      </datalist>
      <div className="lis-tpled">
        <aside className="lis-tpled-side">
          <div className="lis-tpled-actions">
            <button type="button" className="hip-btn ghost" onClick={newTemplate}>
              <IconPlus size={14} />
              新建模板
            </button>
            <button type="button" className="hip-btn" onClick={saveTemplate}>
              <IconDeviceFloppy size={14} />
              {isNew ? '创建模板' : '保存模板'}
            </button>
          </div>
          <div className="lis-tpled-tabs" role="tablist" aria-label="模板编辑页签">
            {LAB_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={tab === t.key ? 'is-on' : ''}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="lis-tpled-body">
            {tab === 'templates' && (
              <>
                <div className="lis-tpl-list">
                  {templates.map((t) => (
                    <div key={t.id} className={`lis-tpl-item${editing.id === t.id ? ' is-active' : ''}`}>
                      <button type="button" className="lis-tpl-pick" onClick={() => pickTemplate(t)}>
                        <strong>{t.name || '未命名模板'}</strong>
                        <span className="hip-dim">
                          {LAB_LAYOUT_LABELS[t.layout]} · {t.items.length} 项{isOverridden(t.id) ? ' · 已覆盖' : isBuiltin(t.id) ? ' · 内置' : ' · 自定义'}
                        </span>
                      </button>
                      {(isOverridden(t.id) || isSavedCustom(t.id)) && (
                        <button
                          type="button"
                          className="hip-linkbtn danger"
                          aria-label={`删除模板 ${t.name}`}
                          title={isOverridden(t.id) ? '恢复内置模板' : '删除模板'}
                          onClick={() => deleteTemplate(t)}
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {isNew && <p className="pacs-hint">当前正在编辑未保存的新模板：在「基本信息」填写名称与标题后点「创建模板」保存。</p>}
                <p className="pacs-hint">选中模板后，其余页签的调整都作用于它；保存后登记与打印立即生效。</p>
              </>
            )}

            {tab === 'basic' && (
              <div className="pacs-card lis-tpled-basic">
                <div className="lis-basic-grid">
                  <label className="hip-field">
                    <span>模板名称 <i>*</i></span>
                    <input className="hip-input" value={editing.name} placeholder="如：血常规（双栏）" onChange={(e) => patch({ name: e.target.value })} />
                  </label>
                  <label className="hip-field">
                    <span>版式</span>
                    <select className="hip-input" value={editing.layout} onChange={(e) => patch({ layout: e.target.value as LabLayout })}>
                      {(Object.keys(LAB_LAYOUT_LABELS) as LabLayout[]).map((k) => (
                        <option key={k} value={k}>{LAB_LAYOUT_LABELS[k]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="hip-field lis-span2">
                    <span>报告单标题 <i>*</i></span>
                    <input className="hip-input" value={editing.title} placeholder="如：示例社区卫生服务中心检验报告单" onChange={(e) => patch({ title: e.target.value })} />
                  </label>
                  <label className="hip-field">
                    <span>机构名（水印）</span>
                    <input className="hip-input" value={editing.clinic} onChange={(e) => patch({ clinic: e.target.value })} />
                  </label>
                  <label className="hip-field">
                    <span>检验科电话（免责声明）</span>
                    <input className="hip-input" value={editing.phone} onChange={(e) => patch({ phone: e.target.value })} />
                  </label>
                </div>
                <LabSlider
                  label={editing.layout === 'single' ? '每页明细行数（行）' : '每栏行数（行）'}
                  value={editing.rowsPerPage}
                  min={1}
                  max={30}
                  onChange={(v) => patch({ rowsPerPage: v })}
                />
                <LabSlider label="明细行间距（mm）" value={editing.rowGap ?? 0} min={0} max={5} step={0.5} onChange={(v) => patch({ rowGap: v })} />
                <LabSlider label="信息行间距（mm）" value={editing.infoRowGap ?? 0} min={0} max={5} step={0.5} onChange={(v) => patch({ infoRowGap: v })} />
                <LabSlider label="信息表间距（mm）" value={editing.infoTableGap ?? 0} min={0} max={10} step={0.5} onChange={(v) => patch({ infoTableGap: v })} />
                <div className="lis-basic-grid">
                  <label className="hip-field">
                    <span>标题字号</span>
                    <select className="hip-input" value={String(editing.titleFontSize ?? 15)} onChange={(e) => patch({ titleFontSize: Number(e.target.value) })}>
                      {LAB_FONT_SIZES.map((n) => (
                        <option key={n} value={String(n)}>{n}px</option>
                      ))}
                    </select>
                  </label>
                  <label className="hip-field">
                    <span>信息列字号</span>
                    <select className="hip-input" value={String(editing.infoFontSize ?? 12)} onChange={(e) => patch({ infoFontSize: Number(e.target.value) })}>
                      {LAB_FONT_SIZES.map((n) => (
                        <option key={n} value={String(n)}>{n}px</option>
                      ))}
                    </select>
                  </label>
                  <label className="hip-field">
                    <span>明细字号</span>
                    <select className="hip-input" value={String(editing.bodyFontSize ?? 12)} onChange={(e) => patch({ bodyFontSize: Number(e.target.value) })}>
                      {LAB_FONT_SIZES.map((n) => (
                        <option key={n} value={String(n)}>{n}px</option>
                      ))}
                    </select>
                  </label>
                  <label className="hip-field">
                    <span>字体</span>
                    <select className="hip-input" value={editing.fontFamily ?? LAB_FONT_FAMILY} onChange={(e) => patch({ fontFamily: e.target.value })}>
                      {LAB_FONT_OPTIONS.map((f) => (
                        <option key={f.label} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="pacs-check lis-basic-check">
                  <input type="checkbox" checked={editing.watermark} onChange={(e) => patch({ watermark: e.target.checked })} />
                  <span>打印背景水印</span>
                </label>
                <LabSlider
                  label="水印透明度（%）"
                  value={Math.round((editing.watermarkOpacity ?? 0.5) * 100)}
                  min={5}
                  max={100}
                  step={5}
                  onChange={(v) => patch({ watermarkOpacity: v / 100 })}
                />
              </div>
            )}

            {tab === 'cells' && (
              <>
                <LabCellsPanel title="表头信息列" cells={editing.headerCells} onChange={(next) => patch({ headerCells: next })} />
                <LabCellsPanel title="表尾信息列" cells={editing.footerCells} onChange={(next) => patch({ footerCells: next })} />
                <p className="pacs-hint">数据字段填变量名（共 {LAB_VARIABLE_KEYS.length} 个，输入框有建议），打印时按变量取值、未提供的变量留空。</p>
              </>
            )}

            {tab === 'items' && (
              <div className="lis-subpanel">
                <div className="lis-subhead">
                  <h4>检验项目 · {editing.items.length} 项</h4>
                  <button type="button" className="hip-linkbtn" onClick={onOpenDictionary}>
                    <IconBook size={13} />
                    项目字典
                  </button>
                </div>
                <p className="pacs-hint">项目名 / 单位 / 参考值在项目字典中维护，此处只能添加、移除与排序；结果按编码自动映射。</p>
                <div className="lis-addrow">
                  <label className="hip-field">
                    <span>从项目字典选择</span>
                    <select className="hip-input" value={addCode} onChange={(e) => setAddCode(e.target.value)}>
                      <option value="">请选择项目</option>
                      {fields.filter((f) => !editing.items.includes(f.code)).map((f) => (
                        <option key={f.code} value={f.code}>{f.code} {f.name}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="hip-btn ghost"
                    disabled={!addCode}
                    onClick={() => {
                      patch({ items: [...editing.items, addCode] })
                      setAddCode('')
                    }}
                  >
                    <IconPlus size={14} />
                    添加
                  </button>
                </div>
                <div className="lis-itemlist">
                  {editing.items.length === 0 && <p className="pacs-hint">还没有项目，请从字典添加。</p>}
                  {editing.items.map((code, index) => {
                    const d = map[code]
                    return (
                      <div key={code} className="lis-itemrow">
                        <span className="lis-itemno">{index + 1}</span>
                        <span className="lis-itemname">
                          {d?.name ?? code}
                          {d ? <em>{d.abbr}</em> : null}
                        </span>
                        <span className="lis-itemunit">{d?.unit ?? ''}</span>
                        <span className="lis-itemref">{d?.ref ?? ''}</span>
                        <button type="button" aria-label="上移" title="上移" disabled={index === 0} onClick={() => moveItem(index, -1)}>
                          <IconArrowUp size={13} />
                        </button>
                        <button type="button" aria-label="下移" title="下移" disabled={index === editing.items.length - 1} onClick={() => moveItem(index, 1)}>
                          <IconArrowDown size={13} />
                        </button>
                        <button type="button" aria-label="移除项目" title="从模板移除该项目" onClick={() => patch({ items: editing.items.filter((_, i) => i !== index) })}>
                          <IconTrash size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {tab === 'columns' && (
              <div className="lis-subpanel">
                <div className="lis-subhead">
                  <h4>明细列 · {editing.bodyColumns.length} 列</h4>
                </div>
                <div className="lis-cardlist">
                  {editing.bodyColumns.map((col, index) => (
                    <div key={index} className="lis-cellcard">
                      <div className="lis-cellrow">
                        <label className="hip-field">
                          <span>排列位置</span>
                          <select className="hip-input" value={String(index)} onChange={(e) => moveColumn(index, Number(e.target.value))}>
                            {editing.bodyColumns.map((_, i) => (
                              <option key={i} value={String(i)}>第 {i + 1} 列</option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="hip-linkbtn danger lis-cell-del"
                          onClick={() => patch({ bodyColumns: editing.bodyColumns.filter((_, i) => i !== index) })}
                        >
                          <IconTrash size={13} />
                          删除
                        </button>
                      </div>
                      <div className="lis-cellrow">
                        <label className="hip-field">
                          <span>表头文字</span>
                          <input
                            className="hip-input"
                            value={col.label}
                            onChange={(e) =>
                              patch({ bodyColumns: editing.bodyColumns.map((c, i) => (i === index ? { ...c, label: e.target.value } : c)) })
                            }
                          />
                        </label>
                        <label className="hip-field">
                          <span>数据映射</span>
                          <select
                            className="hip-input"
                            value={col.field}
                            onChange={(e) =>
                              patch({
                                bodyColumns: editing.bodyColumns.map((c, i) =>
                                  i === index ? { ...c, field: e.target.value as LabItemField } : c,
                                ),
                              })
                            }
                          >
                            {LAB_ITEM_FIELDS.map((f) => (
                              <option key={f.value} value={f.value}>{f.label}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="lis-cellrow">
                        <label className="hip-field">
                          <span>列宽（mm）</span>
                          <input
                            className="hip-input"
                            inputMode="decimal"
                            value={String(col.width ?? 15)}
                            onChange={(e) =>
                              patch({
                                bodyColumns: editing.bodyColumns.map((c, i) =>
                                  i === index ? { ...c, width: Number(e.target.value) || 15 } : c,
                                ),
                              })
                            }
                          />
                        </label>
                        <label className="hip-field">
                          <span>对齐方式</span>
                          <select
                            className="hip-input"
                            value={col.align ?? 'left'}
                            onChange={(e) =>
                              patch({
                                bodyColumns: editing.bodyColumns.map((c, i) =>
                                  i === index ? { ...c, align: e.target.value as LabAlign } : c,
                                ),
                              })
                            }
                          >
                            {LAB_ALIGN_OPTIONS.map((a) => (
                              <option key={a.value} value={a.value}>{a.label}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="hip-btn ghost"
                  onClick={() => patch({ bodyColumns: [...editing.bodyColumns, { field: 'unit', label: '新列', width: 20, align: 'center' }] })}
                >
                  <IconPlus size={14} />
                  添加一列
                </button>
              </div>
            )}
          </div>
        </aside>

        <section className="lis-tpled-preview">
          <div className="lis-preview-head">
            <div>
              <strong>实时预览</strong>
              <span className="hip-dim">A5 横向 210×148mm · 示例数据，随编辑实时更新</span>
            </div>
            <button type="button" className="hip-btn ghost" onClick={() => setPreviewOpen(true)}>
              <IconPrinter size={14} />
              打印预览
            </button>
          </div>
          {overflow && <p className="lis-overflow">内容超出一页纸，底部表尾会被裁切：请减少行数 / 间距或调小字号。</p>}
          <div className="lis-zoomrow">
            <span>缩放</span>
            <input type="range" min={30} max={150} step={5} value={zoom} aria-label="预览缩放" onChange={(e) => setZoom(Number(e.target.value))} />
            <span className="hip-num">{zoom}%</span>
            <button type="button" className="hip-btn ghost sm" onClick={() => setZoom(fitLabZoom(canvasRef.current?.clientWidth ?? 0))}>
              适应宽度
            </button>
          </div>
          <div className="lis-tpled-canvas" ref={canvasRef}>
            <div className="lis-zoomstage" style={{ zoom: zoom / 100 }}>
              <LabReportPaper template={previewTpl} variables={previewVars} items={previewItems} fields={fields} />
            </div>
          </div>
        </section>
      </div>

      {previewOpen && (
        <HipModal title={`打印预览 · ${editing.name || '未命名模板'}`} onClose={() => setPreviewOpen(false)} width={860}>
          <div className="lis-paperwrap">
            <LabReportPaper template={previewTpl} variables={previewVars} items={previewItems} fields={fields} />
          </div>
          <div className="hip-modal-foot" style={{ padding: '0 4px 4px' }}>
            <span className="hip-dim" style={{ marginRight: 'auto' }}>
              A5 横向 210×148mm · 按「{editing.layout === 'single' ? '每页明细行数' : '每栏行数'}」自动分页
            </span>
            <button type="button" className="hip-btn ghost" onClick={() => setPreviewOpen(false)}>关闭</button>
            <button
              type="button"
              className="hip-btn"
              onClick={() => showToast(`打印任务已发送：${editing.name || '未命名模板'} · A5 横向（演示）`)}
            >
              <IconPrinter size={14} />
              打印
            </button>
          </div>
        </HipModal>
      )}
    </>
  )
}

// ---------- 项目字典 ----------

const EMPTY_FIELD: FieldDef = { code: '', name: '', abbr: '', category: '血常规', type: '数值', unit: '', ref: '' }

function LoincView({
  fields,
  setFields,
  showToast,
}: {
  fields: FieldDef[]
  setFields: (next: FieldDef[]) => void
  showToast: (text: string) => void
}) {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<'全部' | FieldCategory>('全部')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editing, setEditing] = useState<{ isNew: boolean; draft: FieldDef } | null>(null)
  const [delTarget, setDelTarget] = useState<FieldDef | null>(null)

  const filtered = fields.filter((f) => {
    if (category !== '全部' && f.category !== category) return false
    const kw = keyword.trim().toLowerCase()
    if (!kw) return true
    return [f.code, f.name, f.abbr].some((t) => t.toLowerCase().includes(kw))
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safe = Math.min(page, totalPages)
  const pageRows = filtered.slice((safe - 1) * pageSize, safe * pageSize)

  const saveEditing = () => {
    if (!editing) return
    const d = { ...editing.draft, code: editing.draft.code.trim(), name: editing.draft.name.trim(), abbr: editing.draft.abbr.trim() }
    if (!d.code || !d.name || !d.abbr) {
      showToast('LOINC 编码、项目名称与缩写均为必填')
      return
    }
    if (editing.isNew && fields.some((f) => f.code === d.code)) {
      showToast(`LOINC 编码已存在：${d.code}`)
      return
    }
    if (d.type === '枚举' && !d.options?.length) {
      d.options = [...ENUM_OPTIONS]
    }
    if (d.type === '数值') {
      const nums = d.ref.match(/[\d.]+/g) ?? []
      if (d.ref.includes('–') && nums.length >= 2) {
        d.low = Number(nums[0])
        d.high = Number(nums[1])
      } else if (d.ref.startsWith('＜') && nums.length >= 1) {
        d.low = undefined
        d.high = Number(nums[0])
      } else if (d.ref.startsWith('＞') && nums.length >= 1) {
        d.low = Number(nums[0])
        d.high = undefined
      } else {
        d.low = undefined
        d.high = undefined
      }
    } else {
      d.low = undefined
      d.high = undefined
    }
    // 已有字段的编码是只读主键，按编码原位替换
    const next = editing.isNew ? [...fields, d] : fields.map((f) => (f.code === d.code ? d : f))
    setFields(next)
    setEditing(null)
    showToast(editing.isNew ? `已添加字段：${d.name}（${d.code}）` : `已保存字段：${d.name}`)
  }

  return (
    <>
      <HipHead
        title="项目字典"
        sub="临床 · LIS 工作台 · LOINC 字段字典：手工登记、模板与提示箭头共用同一份定义；增删改即时生效（演示数据仅保存在本页状态）。"
        icon={<IconDatabase size={18} />}
      />
      <div className="hip-filter">
        <label className="hip-field" style={{ width: 230 }}>
          <span>编码 / 项目名称 / 缩写</span>
          <input className="hip-input" value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} placeholder="输入关键字搜索" />
        </label>
        <label className="hip-field" style={{ width: 120 }}>
          <span>分类</span>
          <select className="hip-input" value={category} onChange={(e) => { setCategory(e.target.value as '全部' | FieldCategory); setPage(1) }}>
            <option value="全部">全部分类</option>
            <option value="血常规">血常规</option>
            <option value="尿常规">尿常规</option>
            <option value="生化">生化</option>
          </select>
        </label>
        <button type="button" className="hip-btn" onClick={() => setEditing({ isNew: true, draft: { ...EMPTY_FIELD } })}>
          <IconPlus size={14} />
          添加字段
        </button>
        <span className="hip-toolbar-spacer" />
        <span className="hip-count">共 {fields.length} 项 · 筛选后 {filtered.length} 项</span>
      </div>
      <div className="hip-tablewrap">
        <table className="hip-table">
          <thead>
            <tr>
              <th style={{ width: 86 }}>LOINC 编码</th>
              <th>项目名称</th>
              <th style={{ width: 76 }}>缩写</th>
              <th style={{ width: 74 }}>分类</th>
              <th style={{ width: 56 }}>类型</th>
              <th style={{ width: 78 }}>单位</th>
              <th style={{ width: 118 }}>参考范围</th>
              <th style={{ width: 108 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && <HipEmptyRow colSpan={8}>没有匹配的字典项</HipEmptyRow>}
            {pageRows.map((f) => (
              <tr key={f.code}>
                <td className="hip-mono">{f.code}</td>
                <td>{f.name}</td>
                <td className="hip-mono">{f.abbr}</td>
                <td>{f.category}</td>
                <td>{f.type}</td>
                <td>{f.unit || '—'}</td>
                <td>{f.ref}</td>
                <td>
                  <div className="hip-rowact">
                    <button type="button" className="hip-linkbtn" onClick={() => setEditing({ isNew: false, draft: { ...f } })}>
                      <IconPencil size={13} />
                      编辑
                    </button>
                    <button type="button" className="hip-linkbtn danger" onClick={() => setDelTarget(f)}>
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
      <HipPager
        page={safe}
        totalPages={totalPages}
        pageSize={pageSize}
        summary={`共 ${fields.length} 项 · 筛选后 ${filtered.length} 项`}
        onPage={setPage}
        onSize={(n) => { setPageSize(n); setPage(1) }}
      />

      {editing && (
        <HipModal title={editing.isNew ? '添加字典字段' : `编辑字段 · ${editing.draft.code}`} onClose={() => setEditing(null)} width={520}>
          <div className="hip-modal-body">
            <div className="hip-form2">
              <label className="hip-field">
                <span>LOINC 编码 <i>*</i></span>
                <input className="hip-input" value={editing.draft.code} readOnly={!editing.isNew} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, code: e.target.value } })} placeholder="如 6690-2" />
              </label>
              <label className="hip-field">
                <span>项目缩写 <i>*</i></span>
                <input className="hip-input" value={editing.draft.abbr} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, abbr: e.target.value } })} placeholder="如 WBC" />
              </label>
            </div>
            <label className="hip-field">
              <span>项目名称 <i>*</i></span>
              <input className="hip-input" value={editing.draft.name} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, name: e.target.value } })} placeholder="如 白细胞计数" />
            </label>
            <div className="hip-form2">
              <label className="hip-field">
                <span>分类</span>
                <select className="hip-input" value={editing.draft.category} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, category: e.target.value as FieldCategory } })}>
                  <option value="血常规">血常规</option>
                  <option value="尿常规">尿常规</option>
                  <option value="生化">生化</option>
                </select>
              </label>
              <label className="hip-field">
                <span>类型</span>
                <select className="hip-input" value={editing.draft.type} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, type: e.target.value as FieldType } })}>
                  <option value="数值">数值</option>
                  <option value="枚举">枚举</option>
                </select>
              </label>
              <label className="hip-field">
                <span>单位</span>
                <input className="hip-input" value={editing.draft.unit} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, unit: e.target.value } })} placeholder="如 10^9/L" />
              </label>
              <label className="hip-field">
                <span>参考范围</span>
                <input className="hip-input" value={editing.draft.ref} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, ref: e.target.value } })} placeholder="如 3.5–9.5 / 阴性" />
              </label>
            </div>
            {editing.draft.type === '枚举' && (
              <label className="hip-field">
                <span>枚举值（逗号分隔）</span>
                <input className="hip-input" value={(editing.draft.options ?? ENUM_OPTIONS).join(',')} onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, options: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean) } })} />
              </label>
            )}
            <p className="pacs-hint">数值型的参考范围支持「3.5–9.5」「＜5.2」「＞1.0」写法，保存后按此推算 ↑ / ↓ 提示。</p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setEditing(null)}>取消</button>
              <button type="button" className="hip-btn" onClick={saveEditing}>保存</button>
            </div>
          </div>
        </HipModal>
      )}

      {delTarget && (
        <HipModal title="删除字典字段" onClose={() => setDelTarget(null)} width={420}>
          <div className="hip-modal-body">
            <p className="hip-p">将删除字段「{delTarget.name}（{delTarget.abbr} · {delTarget.code}）」，使用该字段的模板与手工登记将不再显示它；不可恢复。</p>
            <div className="hip-modal-foot">
              <button type="button" className="hip-btn ghost" onClick={() => setDelTarget(null)}>取消</button>
              <button
                type="button"
                className="hip-btn danger"
                onClick={() => {
                  setFields(fields.filter((f) => f.code !== delTarget.code))
                  showToast(`已删除字段：${delTarget.name}`)
                  setDelTarget(null)
                }}
              >
                确认删除
              </button>
            </div>
          </div>
        </HipModal>
      )}
    </>
  )
}