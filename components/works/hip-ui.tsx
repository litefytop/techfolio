'use client'

// hip-client 临床工作台 Demo 的共享小件（PacsPreview / LisPreview 共用）：
// 侧栏外壳（镜像 hip-client 临床模式的 WorkspaceLayout + SidebarNav）、弹窗、分页、toast、
// 以及一块模拟 DR 胸片的 SVG（阅片器 / 缩略图占位用，纯矢量绘制，不含任何真实影像）。
// 纯前端 mock：不连院内服务、不读 DICOM 文件。

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconLogout, IconX } from '@tabler/icons-react'

// ---- toast ----

export function useHipToast(): [ReactNode, (text: string) => void] {
  const [msg, setMsg] = useState('')
  const timer = useRef<number | null>(null)
  const show = (text: string) => {
    setMsg(text)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(''), 3200)
  }
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )
  return [msg ? <p className="hip-toast" role="status">{msg}</p> : null, show]
}

// ---- 侧栏外壳（镜像临床工作台：左侧分组导航 + 底部账户格） ----

export interface HipNavItem {
  key: string
  label: string
  icon: ReactNode
}

export interface HipNavGroup {
  label: string
  items: HipNavItem[]
}

export function HipShell({
  workbench,
  groups,
  active,
  onSelect,
  user,
  toast,
  children,
}: {
  /** 品牌副标题（如「临床 · 影像工作台」） */
  workbench: string
  groups: HipNavGroup[]
  active: string
  onSelect: (key: string) => void
  user: { name: string; role: string }
  toast?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="hip">
      <aside className="hip-side">
        <div className="hip-brand">
          HIP 客户端
          <i>{workbench}</i>
        </div>
        <nav className="hip-nav" aria-label="工作台导航">
          {groups.map((g) => (
            <div key={g.label} className="hip-navgroup">
              <span className="hip-group">{g.label}</span>
              {g.items.map((it) => (
                <button
                  key={it.key}
                  type="button"
                  aria-current={active === it.key ? 'page' : undefined}
                  className={`hip-navbtn${active === it.key ? ' is-on' : ''}`}
                  onClick={() => onSelect(it.key)}
                >
                  {it.icon}
                  <span>{it.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="hip-user">
          <span className="hip-avatar" aria-hidden="true">{user.name.slice(0, 1)}</span>
          <span className="hip-user-body">
            <strong>{user.name}</strong>
            <i>{user.role}</i>
          </span>
          <IconLogout size={14} className="hip-user-out" aria-hidden="true" />
        </div>
      </aside>
      <main className="hip-main">{children}</main>
      {toast}
    </div>
  )
}

// ---- 页头 ----

export function HipHead({ title, sub, icon }: { title: string; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="hip-head">
      <h4>
        {icon}
        {title}
      </h4>
      {sub && <p>{sub}</p>}
    </div>
  )
}

// ---- 弹窗（镜像真实 Dialog 皮肤：居中卡片 + 图标关闭） ----

export function HipModal({
  title,
  onClose,
  width,
  children,
}: {
  title: string
  onClose: () => void
  /** 卡片最大宽度（px），缺省 520 */
  width?: number
  children: ReactNode
}) {
  return (
    <div className="hip-modal-root" onClick={onClose}>
      <div
        className="hip-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={width ? { maxWidth: width } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hip-modal-head">
          <h5>{title}</h5>
          <button type="button" className="hip-x" onClick={onClose} aria-label="关闭弹窗">
            <IconX size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ---- 分页（右对齐：每页条数 + 上一页 / 页码 / 共 N 页 / 下一页） ----

export function HipPager({
  page,
  totalPages,
  pageSize,
  options = [10, 20, 50],
  summary,
  onPage,
  onSize,
}: {
  page: number
  totalPages: number
  pageSize: number
  options?: number[]
  summary?: string
  onPage: (page: number) => void
  onSize?: (size: number) => void
}) {
  const safe = Math.min(Math.max(1, page), Math.max(1, totalPages))
  return (
    <div className="hip-pgn">
      {summary && <span className="hip-pgn-sum">{summary}</span>}
      <label className="hip-pgn-label">
        每页
        <select
          className="hip-pgn-size"
          value={pageSize}
          onChange={(e) => onSize?.(Number(e.target.value))}
          aria-label="每页条数"
        >
          {options.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="hip-pgn-actions">
        <button
          type="button"
          className="hip-pgn-nav"
          disabled={safe <= 1}
          onClick={() => onPage(safe - 1)}
          aria-label="上一页"
        >
          ‹
        </button>
        <span className="hip-pgn-page">
          {safe} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          className="hip-pgn-nav"
          disabled={safe >= totalPages}
          onClick={() => onPage(safe + 1)}
          aria-label="下一页"
        >
          ›
        </button>
      </div>
    </div>
  )
}

// ---- 状态章 ----

export type HipChipTone = 'info' | 'ok' | 'warn' | 'mute' | 'danger' | 'primary'

export function HipChip({ tone = 'mute', children }: { tone?: HipChipTone; children: ReactNode }) {
  return <span className={`hip-chip ${tone}`}>{children}</span>
}

// ---- 用药/分页等通用的「每页条数」以外：一个简单的表格空行 ----

export function HipEmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="hip-emptycell">{children}</td>
    </tr>
  )
}

// ---- 模拟 DR 平片（纯 SVG 绘制的示意片，不含真实影像；按检查部位给出不同解剖形态） ----

export type XrayKind = 'chest' | 'spine' | 'knee' | 'abdomen' | 'ankle'

const XRAY_LABEL: Record<XrayKind, string> = {
  chest: '胸部正位',
  spine: '腰椎正位',
  knee: '膝关节正位',
  abdomen: '腹部立位',
  ankle: '踝关节正位',
}

/** 检查部位 → 示意片类型（未知部位按胸部处理） */
export function xrayKindOf(bodyPart: string): XrayKind {
  if (bodyPart.includes('腰') || bodyPart.includes('椎')) return 'spine'
  if (bodyPart.includes('膝')) return 'knee'
  if (bodyPart.includes('腹')) return 'abdomen'
  if (bodyPart.includes('踝')) return 'ankle'
  return 'chest'
}

export function MockXray({ variant = 0, kind = 'chest', className = '' }: { variant?: number; kind?: XrayKind; className?: string }) {
  const rot = [-1.4, 0.9, 0.2, 1.6, -0.6][variant % 5]
  return (
    <svg viewBox="0 0 512 512" className={`hip-xray ${className}`} role="img" aria-label={`模拟 DR ${XRAY_LABEL[kind]}影像`}>
      <defs>
        <radialGradient id="xr-body" cx="50%" cy="44%" r="64%">
          <stop offset="0%" stopColor="#e2e7eb" />
          <stop offset="42%" stopColor="#aab3bc" />
          <stop offset="76%" stopColor="#47505b" />
          <stop offset="100%" stopColor="#0a0d12" />
        </radialGradient>
        <radialGradient id="xr-lung" cx="50%" cy="44%" r="60%">
          <stop offset="0%" stopColor="#141920" />
          <stop offset="62%" stopColor="#2a333f" />
          <stop offset="100%" stopColor="#6d7886" />
        </radialGradient>
        <linearGradient id="xr-spine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7a8592" />
          <stop offset="50%" stopColor="#d6dce2" />
          <stop offset="100%" stopColor="#7a8592" />
        </linearGradient>
        <linearGradient id="xr-bone" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8f99a4" />
          <stop offset="28%" stopColor="#d9dfe5" />
          <stop offset="52%" stopColor="#eef1f4" />
          <stop offset="78%" stopColor="#c4ccd4" />
          <stop offset="100%" stopColor="#828d99" />
        </linearGradient>
        <filter id="xr-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id="xr-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
      </defs>
      <rect width="512" height="512" fill="#04060a" />
      <g transform={`rotate(${rot} 256 256)`}>
        {kind === 'chest' && <ChestShapes variant={variant} />}
        {kind === 'spine' && <SpineShapes />}
        {kind === 'knee' && <KneeShapes />}
        {kind === 'abdomen' && <AbdomenShapes />}
        {kind === 'ankle' && <AnkleShapes variant={variant} />}
      </g>
      {/* 暗角 */}
      <rect width="512" height="512" fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="40" />
    </svg>
  )
}

/** 胸部正位：肺野、肋骨弓、心影；部分序列带淡片影（AI 辅助分析的演示对象） */
function ChestShapes({ variant }: { variant: number }) {
  return (
    <>
      {/* 躯干轮廓 */}
      <path
        d="M28 512 C24 360 36 190 74 112 C108 44 178 14 256 14 C334 14 404 44 438 112 C476 190 488 360 484 512 Z"
        fill="url(#xr-body)"
      />
      {/* 颈部 */}
      <path d="M214 0 L298 0 L306 96 C286 118 226 118 206 96 Z" fill="#8d96a1" opacity="0.82" />
      {/* 锁骨 */}
      <path d="M96 124 C150 104 210 100 250 112" stroke="#dde2e7" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.78" />
      <path d="M416 124 C362 104 302 100 262 112" stroke="#dde2e7" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.78" />
      {/* 双肺野 */}
      <path
        d="M86 178 C108 132 178 128 214 160 C228 210 228 288 214 352 C200 398 158 408 132 386 C100 356 78 270 86 178 Z"
        fill="url(#xr-lung)"
        filter="url(#xr-blur)"
      />
      <path
        d="M426 178 C404 132 334 128 298 160 C284 210 284 288 298 352 C312 398 354 408 380 386 C412 356 434 270 426 178 Z"
        fill="url(#xr-lung)"
        filter="url(#xr-blur)"
      />
      {/* 肺纹理（支气管血管束） */}
      <g stroke="#c9d1d9" fill="none" opacity="0.32" strokeLinecap="round" filter="url(#xr-soft)">
        <path d="M206 196 C176 206 150 226 134 252" strokeWidth="2.4" />
        <path d="M182 216 C170 232 160 252 152 274" strokeWidth="1.6" />
        <path d="M208 242 C184 256 164 278 150 302" strokeWidth="2.2" />
        <path d="M176 282 C166 300 158 320 152 340" strokeWidth="1.5" />
        <path d="M306 196 C336 206 362 226 378 252" strokeWidth="2.4" />
        <path d="M330 216 C342 232 352 252 360 274" strokeWidth="1.6" />
        <path d="M304 242 C328 256 348 278 362 302" strokeWidth="2.2" />
        <path d="M336 282 C346 300 354 320 360 340" strokeWidth="1.5" />
        {variant === 1 && <path d="M318 300 C336 312 350 330 358 350" strokeWidth="1.8" />}
        {variant === 3 && <path d="M150 316 C164 330 176 346 184 362" strokeWidth="1.8" />}
      </g>
      {/* 肋骨弓 */}
      <g stroke="#e7ebef" fill="none" opacity="0.4" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i}>
            <path
              d={`M${104 + i * 3} ${182 + i * 30} C${150 - i * 2} ${160 + i * 30} 204 ${172 + i * 30} 236 ${196 + i * 28}`}
              strokeWidth="5"
            />
            <path
              d={`M${408 - i * 3} ${182 + i * 30} C${362 + i * 2} ${160 + i * 30} 308 ${172 + i * 30} 276 ${196 + i * 28}`}
              strokeWidth="5"
            />
          </g>
        ))}
      </g>
      {/* 脊柱 */}
      <rect x="242" y="96" width="28" height="352" rx="8" fill="url(#xr-spine)" opacity="0.9" />
      <g stroke="#5a6572" strokeWidth="2" opacity="0.55">
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1="242" y1={118 + i * 28} x2="270" y2={118 + i * 28} />
        ))}
      </g>
      {/* 纵隔与心影 */}
      <path
        d="M238 150 C216 176 214 236 226 300 C236 348 260 368 286 366 C318 362 336 326 336 282 C336 232 316 176 276 152 Z"
        fill="#cdd4db"
        opacity="0.92"
        filter="url(#xr-soft)"
      />
      <path d="M276 150 C304 168 322 214 324 262" stroke="#e8ecf0" strokeWidth="4" opacity="0.5" fill="none" />
      {/* 气管与主动脉弓 */}
      <path d="M256 96 C256 126 250 146 236 162" stroke="#2c343d" strokeWidth="10" fill="none" opacity="0.7" strokeLinecap="round" />
      <circle cx="286" cy="176" r="18" fill="#b9c1c9" opacity="0.55" filter="url(#xr-soft)" />
      {/* 膈顶与肋膈角 */}
      <path
        d="M76 420 C130 372 196 356 256 388 C316 356 382 372 436 420 C400 452 330 468 256 468 C182 468 112 452 76 420 Z"
        fill="#a9b1ba"
        opacity="0.88"
        filter="url(#xr-blur)"
      />
      <path d="M96 418 C142 386 196 374 240 392" stroke="#e3e8ec" strokeWidth="3" fill="none" opacity="0.5" />
      <path d="M416 418 C370 386 316 374 272 392" stroke="#e3e8ec" strokeWidth="3" fill="none" opacity="0.5" />
      {/* 示意病灶（部分序列片源带淡片影，AI 辅助分析的演示对象） */}
      {(variant === 1 || variant === 4) && <ellipse cx="344" cy="300" rx="34" ry="26" fill="#e9edf1" opacity="0.5" filter="url(#xr-blur)" />}
      {variant === 3 && <ellipse cx="168" cy="322" rx="24" ry="20" fill="#e3e8ec" opacity="0.35" filter="url(#xr-blur)" />}
    </>
  )
}

/** 腰椎正位：L1–L5 椎体、横突、棘突、骶骨与髂骨翼；L4/5 椎间隙稍窄 */
function SpineShapes() {
  const levels = [
    { y: 62, h: 66, x: 200, w: 112, gap: 16 },
    { y: 144, h: 64, x: 196, w: 120, gap: 16 },
    { y: 224, h: 64, x: 192, w: 128, gap: 16 },
    { y: 304, h: 62, x: 188, w: 136, gap: 8 },
    { y: 374, h: 64, x: 184, w: 144, gap: 0 },
  ]
  return (
    <>
      {/* 躯干轮廓 */}
      <path d="M34 512 C30 348 44 190 84 108 C120 36 190 10 256 10 C322 10 392 36 428 108 C468 190 482 348 478 512 Z" fill="url(#xr-body)" />
      {/* 腰大肌影 */}
      <path d="M190 124 C168 232 132 360 100 512" stroke="#dfe5ea" strokeWidth="26" opacity="0.13" fill="none" filter="url(#xr-blur)" />
      <path d="M322 124 C344 232 380 360 412 512" stroke="#dfe5ea" strokeWidth="26" opacity="0.13" fill="none" filter="url(#xr-blur)" />
      {/* 下部肋骨（淡影） */}
      <g stroke="#e7ebef" fill="none" opacity="0.28" strokeLinecap="round">
        <path d="M72 200 C118 164 166 140 210 130" strokeWidth="11" />
        <path d="M440 200 C394 164 346 140 302 130" strokeWidth="11" />
        <path d="M66 260 C112 224 158 202 198 192" strokeWidth="9" />
        <path d="M446 260 C400 224 354 202 314 192" strokeWidth="9" />
      </g>
      {/* 髂骨翼与骶骨 */}
      <path d="M50 512 C46 428 86 382 142 386 C172 388 188 424 180 472 L166 512 Z" fill="#b9c1c9" opacity="0.42" filter="url(#xr-soft)" />
      <path d="M462 512 C466 428 426 382 370 386 C340 388 324 424 332 472 L346 512 Z" fill="#b9c1c9" opacity="0.42" filter="url(#xr-soft)" />
      <path d="M188 436 Q256 424 324 436 L290 512 L222 512 Z" fill="#b0b9c2" opacity="0.6" filter="url(#xr-soft)" />
      <g fill="#1b232c" opacity="0.32">
        <ellipse cx="222" cy="468" rx="10" ry="6" />
        <ellipse cx="290" cy="468" rx="10" ry="6" />
        <ellipse cx="226" cy="492" rx="8" ry="5" />
        <ellipse cx="286" cy="492" rx="8" ry="5" />
      </g>
      {/* 椎体序列 L1–L5 */}
      {levels.map((v, i) => (
        <g key={i}>
          <rect x={v.x - 46} y={v.y + v.h / 2 - 11} width="50" height="22" rx="10" fill="#bcc5cd" opacity="0.55" />
          <rect x={v.x + v.w - 4} y={v.y + v.h / 2 - 11} width="50" height="22" rx="10" fill="#bcc5cd" opacity="0.55" />
          {v.gap > 0 && <rect x={v.x + 10} y={v.y + v.h} width={v.w - 20} height={v.gap} fill="#1a222c" opacity="0.62" filter="url(#xr-soft)" />}
          <rect x={v.x} y={v.y} width={v.w} height={v.h} rx="12" fill="url(#xr-bone)" />
          <rect x={v.x} y={v.y} width={v.w} height={v.h} rx="12" fill="none" stroke="#eef1f4" strokeWidth="3" opacity="0.55" />
          <rect x={v.x + 16} y={v.y + 8} width={v.w - 32} height={v.h - 16} rx="8" fill="#75808c" opacity="0.26" />
          <ellipse cx="256" cy={v.y + v.h / 2} rx="13" ry="21" fill="#e6eaee" opacity="0.42" filter="url(#xr-soft)" />
          <ellipse cx="256" cy={v.y + v.h / 2} rx="13" ry="21" fill="none" stroke="#5f6a76" strokeWidth="2.5" opacity="0.45" />
        </g>
      ))}
      {/* L4、L5 椎体边缘轻度骨质增生 */}
      <path d="M322 314 L342 302 L326 332 Z" fill="#e2e7ec" opacity="0.75" />
      <path d="M190 314 L170 302 L186 332 Z" fill="#e2e7ec" opacity="0.75" />
      <path d="M326 386 L344 378 L328 400 Z" fill="#e2e7ec" opacity="0.65" />
      <path d="M186 386 L168 378 L184 400 Z" fill="#e2e7ec" opacity="0.65" />
    </>
  )
}

/** 膝关节正位：股骨远端、髌骨、胫腓骨近端；内侧关节间隙稍窄、骨端边缘变尖 */
function KneeShapes() {
  return (
    <>
      {/* 大腿至小腿软组织轮廓 */}
      <path
        d="M148 0 L364 0 C362 92 364 158 380 214 C404 252 404 312 380 352 C362 398 354 452 356 512 L156 512 C158 452 150 398 132 352 C108 312 108 252 132 214 C148 158 150 92 148 0 Z"
        fill="url(#xr-body)"
        opacity="0.86"
      />
      {/* 关节周围软组织亮影 */}
      <ellipse cx="256" cy="306" rx="132" ry="118" fill="#dde3e9" opacity="0.2" filter="url(#xr-blur)" />
      {/* 股骨远端 */}
      <path
        d="M196 0 L316 0 L316 200 C348 224 362 268 356 302 C350 338 318 356 288 350 C276 348 268 338 256 338 C244 338 236 348 224 350 C194 356 162 338 156 302 C150 268 164 224 196 200 Z"
        fill="url(#xr-bone)"
      />
      <path
        d="M218 0 L294 0 L294 208 C316 234 324 280 312 308 C300 328 276 330 256 324 C236 330 212 328 200 308 C188 280 196 234 218 208 Z"
        fill="#75808c"
        opacity="0.26"
        filter="url(#xr-soft)"
      />
      <path d="M164 300 C170 338 206 352 232 340" stroke="#eef1f4" strokeWidth="4" opacity="0.5" fill="none" />
      <path d="M348 300 C342 338 306 352 280 340" stroke="#eef1f4" strokeWidth="4" opacity="0.5" fill="none" />
      {/* 髌骨 */}
      <ellipse cx="256" cy="272" rx="36" ry="44" fill="url(#xr-bone)" opacity="0.85" filter="url(#xr-soft)" />
      <ellipse cx="256" cy="274" rx="22" ry="28" fill="#75808c" opacity="0.25" filter="url(#xr-soft)" />
      {/* 胫骨近端与骨干 */}
      <path d="M174 356 L338 356 C340 374 332 386 314 392 L302 512 L210 512 L198 392 C180 386 172 374 174 356 Z" fill="url(#xr-bone)" />
      <path d="M210 400 L302 400 L290 512 L222 512 Z" fill="#75808c" opacity="0.24" filter="url(#xr-soft)" />
      {/* 髁间嵴 */}
      <path d="M232 356 L246 336 L256 356 L266 336 L280 356" fill="none" stroke="#eef1f4" strokeWidth="5" strokeLinejoin="round" opacity="0.75" />
      {/* 腓骨头与腓骨骨干 */}
      <ellipse cx="340" cy="392" rx="18" ry="22" fill="url(#xr-bone)" opacity="0.9" />
      <rect x="332" y="406" width="20" height="106" rx="9" fill="url(#xr-bone)" opacity="0.88" />
      <rect x="338" y="410" width="7" height="98" rx="4" fill="#75808c" opacity="0.25" />
      {/* 关节间隙（内侧稍窄） */}
      <path d="M160 349 C196 358 228 356 252 348" stroke="#0c1118" strokeWidth="9" fill="none" opacity="0.5" filter="url(#xr-soft)" />
      <path d="M260 348 C286 356 314 358 352 349" stroke="#0c1118" strokeWidth="5" fill="none" opacity="0.45" filter="url(#xr-soft)" />
      {/* 骨端边缘稍变尖（骨赘） */}
      <path d="M156 318 L140 316 L156 330 Z" fill="#e2e7ec" opacity="0.7" />
      <path d="M356 318 L372 316 L356 330 Z" fill="#e2e7ec" opacity="0.7" />
      <path d="M174 366 L160 372 L174 378 Z" fill="#e2e7ec" opacity="0.65" />
    </>
  )
}

/** 腹部立位：双侧膈顶与肺底、下部肋骨、腰椎淡影、肠管积气与骨盆 */
function AbdomenShapes() {
  return (
    <>
      {/* 躯干轮廓 */}
      <path d="M30 512 C26 346 40 186 80 104 C118 34 190 10 256 10 C322 10 394 34 432 104 C472 186 486 346 482 512 Z" fill="url(#xr-body)" />
      {/* 双侧肺底（膈上含气暗区） */}
      <path d="M60 128 C68 70 120 32 190 28 C196 62 180 98 146 118 C118 132 82 138 60 128 Z" fill="#141a22" opacity="0.8" filter="url(#xr-blur)" />
      <path d="M452 128 C444 70 392 32 322 28 C316 62 332 98 366 118 C394 132 430 138 452 128 Z" fill="#141a22" opacity="0.8" filter="url(#xr-blur)" />
      {/* 膈顶 */}
      <path d="M58 132 C110 102 176 96 222 118" stroke="#e7ebef" strokeWidth="6" fill="none" opacity="0.5" />
      <path d="M454 132 C402 102 336 96 290 118" stroke="#e7ebef" strokeWidth="6" fill="none" opacity="0.5" />
      {/* 下部肋骨（淡影） */}
      <g stroke="#e7ebef" fill="none" opacity="0.28" strokeLinecap="round">
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path d={`M${88 + i * 2} ${154 + i * 34} C${130 - i} ${132 + i * 34} 168 ${140 + i * 34} 196 ${160 + i * 32}`} strokeWidth="8" />
            <path d={`M${424 - i * 2} ${154 + i * 34} C${382 + i} ${132 + i * 34} 344 ${140 + i * 34} 316 ${160 + i * 32}`} strokeWidth="8" />
          </g>
        ))}
      </g>
      {/* 腰椎淡影 */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x="236" y={176 + i * 48} width="40" height="40" rx="8" fill="url(#xr-spine)" opacity="0.5" />
      ))}
      {/* 腰大肌影 */}
      <path d="M214 190 C190 290 158 390 128 512" stroke="#e2e8ed" strokeWidth="22" opacity="0.14" fill="none" filter="url(#xr-blur)" />
      <path d="M298 190 C322 290 354 390 384 512" stroke="#e2e8ed" strokeWidth="22" opacity="0.14" fill="none" filter="url(#xr-blur)" />
      {/* 胃泡（左上腹，图像右侧） */}
      <ellipse cx="352" cy="180" rx="34" ry="24" fill="#141a22" opacity="0.72" filter="url(#xr-soft)" />
      <path d="M322 188 C340 200 364 200 382 188" stroke="#c9d1d9" strokeWidth="2.5" fill="none" opacity="0.35" />
      {/* 中上腹散在肠管积气 */}
      <g fill="#161d26" opacity="0.55" filter="url(#xr-soft)">
        <ellipse cx="214" cy="250" rx="26" ry="16" />
        <ellipse cx="262" cy="240" rx="22" ry="14" />
        <ellipse cx="302" cy="262" rx="24" ry="15" />
        <ellipse cx="238" cy="294" rx="20" ry="13" />
        <ellipse cx="286" cy="310" rx="26" ry="15" />
        <ellipse cx="220" cy="336" rx="18" ry="12" />
        <ellipse cx="320" cy="332" rx="20" ry="13" />
      </g>
      {/* 结肠气影（两侧） */}
      <path d="M136 250 C126 302 124 362 138 424" stroke="#161d26" strokeWidth="20" opacity="0.45" fill="none" strokeLinecap="round" filter="url(#xr-soft)" />
      <path d="M378 262 C388 312 390 366 376 420" stroke="#161d26" strokeWidth="18" opacity="0.4" fill="none" strokeLinecap="round" filter="url(#xr-soft)" />
      <g stroke="#e7ebef" strokeWidth="3" opacity="0.22" fill="none">
        <path d="M126 282 L146 286" />
        <path d="M124 320 L144 322" />
        <path d="M126 360 L146 360" />
        <path d="M132 398 L150 394" />
        <path d="M386 296 L370 298" />
        <path d="M388 336 L372 336" />
        <path d="M386 376 L370 374" />
      </g>
      {/* 髂骨翼、骶骨与骨盆入口 */}
      <path d="M50 512 C46 436 86 392 140 396 C170 398 186 430 180 476 L168 512 Z" fill="#b9c1c9" opacity="0.45" filter="url(#xr-soft)" />
      <path d="M462 512 C466 436 426 392 372 396 C342 398 326 430 332 476 L344 512 Z" fill="#b9c1c9" opacity="0.45" filter="url(#xr-soft)" />
      <path d="M206 448 Q256 438 306 448 L286 512 L226 512 Z" fill="#b3bbc4" opacity="0.55" filter="url(#xr-soft)" />
      <path d="M182 474 C220 452 292 452 330 474" stroke="#e7ebef" strokeWidth="5" fill="none" opacity="0.35" />
    </>
  )
}

/** 踝关节正位：胫腓骨远端、内/外踝、距骨与中足骨；外侧软组织稍肿胀 */
function AnkleShapes({ variant }: { variant: number }) {
  return (
    <>
      {/* 小腿至足部软组织轮廓 */}
      <path
        d="M164 0 L346 0 C342 96 336 176 332 236 C340 286 372 330 404 382 C416 404 418 450 412 512 L112 512 C104 450 104 404 116 382 C146 330 178 286 186 236 C176 176 170 96 164 0 Z"
        fill="url(#xr-body)"
        opacity="0.84"
      />
      {/* 胫骨远端 */}
      <path d="M202 0 L298 0 L298 246 C318 260 328 282 318 298 C300 310 274 304 256 296 C238 304 212 310 194 298 C184 282 194 260 214 246 Z" fill="url(#xr-bone)" />
      <path d="M222 0 L280 0 L280 252 C292 264 294 280 284 288 C270 290 262 284 256 280 C250 284 242 290 228 288 C218 280 220 264 232 252 Z" fill="#75808c" opacity="0.25" filter="url(#xr-soft)" />
      {/* 内踝 */}
      <path d="M196 282 C176 292 168 312 178 328 C196 338 218 328 226 306 L226 290 Z" fill="url(#xr-bone)" opacity="0.95" />
      {/* 腓骨远端与外踝 */}
      <path d="M314 0 L342 0 L348 286 C350 318 344 344 328 350 C310 346 302 322 304 292 Z" fill="url(#xr-bone)" opacity="0.95" />
      <rect x="322" y="0" width="9" height="300" fill="#75808c" opacity="0.25" />
      <path d="M304 300 C300 326 308 344 328 350 C344 344 350 322 348 296" stroke="#eef1f4" strokeWidth="3" fill="none" opacity="0.5" />
      {/* 胫骨远端关节面（胫距关节上缘） */}
      <path d="M192 296 C216 306 236 306 256 300 C276 306 298 306 322 296" stroke="#eef1f4" strokeWidth="4" fill="none" opacity="0.6" />
      {/* 距骨 */}
      <path d="M204 314 C220 302 292 302 308 314 C318 330 316 346 300 354 L212 354 C196 346 194 330 204 314 Z" fill="url(#xr-bone)" />
      <ellipse cx="256" cy="332" rx="42" ry="14" fill="#75808c" opacity="0.24" filter="url(#xr-soft)" />
      {/* 胫距关节间隙 */}
      <path d="M198 304 C222 314 242 312 256 306 C272 312 292 314 318 304" stroke="#0c1118" strokeWidth="5" fill="none" opacity="0.55" filter="url(#xr-soft)" />
      {/* 跟骨与中足骨（淡影） */}
      <path d="M206 360 L304 360 C312 396 310 430 296 446 L218 446 C198 428 194 392 206 360 Z" fill="#b9c1c9" opacity="0.5" filter="url(#xr-soft)" />
      <g fill="url(#xr-bone)" opacity="0.62" filter="url(#xr-soft)">
        <rect x="206" y="448" width="40" height="32" rx="10" />
        <rect x="252" y="446" width="42" height="34" rx="10" />
        <rect x="298" y="450" width="34" height="30" rx="10" />
      </g>
      <g fill="url(#xr-bone)" opacity="0.4" filter="url(#xr-soft)">
        <rect x="150" y="480" width="18" height="40" rx="8" transform="rotate(-14 159 500)" />
        <rect x="186" y="482" width="18" height="44" rx="8" transform="rotate(-8 195 504)" />
        <rect x="292" y="482" width="18" height="44" rx="8" transform="rotate(8 301 504)" />
        <rect x="330" y="480" width="18" height="40" rx="8" transform="rotate(14 339 500)" />
      </g>
      {/* 外踝周围软组织稍肿胀 */}
      {variant % 2 === 1 && <ellipse cx="342" cy="318" rx="34" ry="42" fill="#dde3e9" opacity="0.3" filter="url(#xr-blur)" />}
    </>
  )
}