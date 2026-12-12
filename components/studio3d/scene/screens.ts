// Canvas 纹理工具：屏幕 / 电视轮播 / 海报 / 标牌 / 观片灯箱的占位内容。
// 明亮卡通配色 + 中文文案，全部本地生成（运行时零请求），按 key 缓存复用。
// 正式版录屏视频纹理替换点见蓝图 04.4（电视 = Litefy 轮播，其余 = 各项目脱敏录屏）。

import * as THREE from 'three'

const cache = new Map<string, THREE.CanvasTexture>()
const INK = '#3a4a68'
const DARK = '#242b45'

function make(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx)
  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 4
  cache.set(key, tex)
  return tex
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// 显示器屏幕：深色底 + 主题色标题条 + 文字行 + 假内容骨架条
export function monitorTexture(title: string, lines: string[], accent: string): THREE.CanvasTexture {
  return make(`mon:${title}`, 512, 320, (ctx) => {
    ctx.fillStyle = DARK
    ctx.fillRect(0, 0, 512, 320)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 512, 52)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 25px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(title, 18, 27, 400)
    ;['#ff6b81', '#ffd166', '#2dd4a7'].forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(470 - i * 24, 26, 8, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.fillStyle = '#aebadb'
    ctx.font = '22px sans-serif'
    lines.forEach((line, i) => ctx.fillText(line, 20, 92 + i * 36, 470))
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#31406b'
      ctx.fillRect(20, 242 + i * 22, 300 - i * 72, 12)
    }
  })
}

// 壁挂电视 · Litefy 组件轮播页（正式版替换为视频纹理）
export function tvTexture(page: number): THREE.CanvasTexture {
  return make(`tv:${page}`, 512, 288, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 512, 288)
    g.addColorStop(0, '#8b7cff')
    g.addColorStop(1, '#b18cff')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 288)
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.font = 'bold 46px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Litefy UI', 256, 62)
    ctx.font = '20px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.88)'
    ctx.fillText('自研前端组件库 · litefy.top', 256, 100)
    if (page === 0) {
      ctx.fillStyle = '#ffffff'
      rr(ctx, 156, 128, 200, 56, 28)
      ctx.fill()
      ctx.fillStyle = '#8b7cff'
      ctx.font = 'bold 24px sans-serif'
      ctx.fillText('Button 按钮', 256, 157)
    } else if (page === 1) {
      ctx.fillStyle = '#ffffff'
      rr(ctx, 146, 118, 220, 118, 14)
      ctx.fill()
      ctx.fillStyle = '#e3ddff'
      rr(ctx, 162, 132, 188, 44, 8)
      ctx.fill()
      ctx.fillStyle = '#8b7cff'
      rr(ctx, 162, 188, 90, 32, 16)
      ctx.fill()
      ctx.font = 'bold 15px sans-serif'
      ctx.fillStyle = '#ffffff'
      ctx.fillText('Card 卡片', 207, 205)
    } else {
      ctx.fillStyle = '#ffffff'
      rr(ctx, 156, 134, 92, 44, 22)
      ctx.fill()
      ctx.fillStyle = '#8b7cff'
      ctx.beginPath()
      ctx.arc(226, 156, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = 'bold 24px sans-serif'
      ctx.fillStyle = '#ffffff'
      ctx.fillText('Switch 开关', 300, 157)
    }
    ;[0, 1, 2].forEach((i) => {
      ctx.beginPath()
      ctx.arc(236 + i * 20, 262, 6, 0, Math.PI * 2)
      ctx.fillStyle = i === page ? '#ffffff' : 'rgba(255,255,255,0.4)'
      ctx.fill()
    })
  })
}

// 走廊海报（技能关键词）
export function posterTexture(label: string, color: string): THREE.CanvasTexture {
  return make(`poster:${label}`, 256, 340, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 256, 340)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 256, 96)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 50px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label.slice(0, 2), 128, 50)
    ctx.fillStyle = INK
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText(label, 128, 152, 226)
    ctx.font = '16px sans-serif'
    ctx.fillStyle = '#8a97b5'
    ctx.fillText('CodeCorridor · 技能海报', 128, 198, 226)
    ;['#ffd166', '#2dd4a7', '#60a5fa', '#ff9fb2'].forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(88 + i * 27, 268, 11, 0, Math.PI * 2)
      ctx.fill()
    })
  })
}

// 白底标牌：首行主题色标题 + 深色正文（房间名 / 门牌 / 结语）
export function textTexture(lines: string[], accent: string, bg = '#ffffff'): THREE.CanvasTexture {
  const h = Math.max(160, 100 + lines.length * 62)
  return make(`txt:${lines.join('|')}:${accent}:${bg}`, 512, h, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, h)
    ctx.strokeStyle = accent
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, 500, h - 12)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    lines.forEach((line, i) => {
      const first = i === 0
      ctx.fillStyle = first ? accent : INK
      ctx.font = first ? 'bold 58px sans-serif' : '32px sans-serif'
      ctx.fillText(line, 256, (h / (lines.length + 0.6)) * (i + 0.9), 470)
    })
  })
}

// 铅门上方电动状态 banner（横向 LED 灯箱）：检查中 = 绿色，空闲 = 灰色
export function statusBannerTexture(active: boolean): THREE.CanvasTexture {
  const main = active ? '#18c07a' : '#9aa7b8'
  const glow = active ? '#0e8f5a' : '#7d8899'
  return make(`banner:${active}`, 512, 128, (ctx) => {
    // 外框（深灰金属）
    ctx.fillStyle = '#2f3550'
    ctx.fillRect(0, 0, 512, 128)
    // 内屏
    ctx.fillStyle = active ? '#0b3d2b' : '#2b3244'
    ctx.fillRect(10, 10, 492, 108)
    // 左侧状态灯块
    ctx.fillStyle = main
    ctx.beginPath()
    ctx.arc(60, 64, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(60, 64, 13, 0, Math.PI * 2)
    ctx.fill()
    // 文案
    ctx.fillStyle = active ? '#9df5cd' : '#c7d0de'
    ctx.font = 'bold 44px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(active ? '检查中 · IN USE' : '空闲 · IDLE', 104, 44)
    ctx.fillStyle = active ? '#5fd6a4' : '#8f9bad'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('DR 影像室 · 铅门连锁', 106, 90)
    // 右侧扫描条（电动感）
    ctx.fillStyle = active ? '#39e59b' : '#525d70'
    ctx.fillRect(440, 22, 6, 84)
  })
}

// 观片灯箱：脱敏 DICOM 测试影像占位（公开测试影像风格，禁用真实患者数据）
export function dicomTexture(): THREE.CanvasTexture {
  return make('dicom', 512, 384, (ctx) => {
    ctx.fillStyle = '#dfe9fb'
    ctx.fillRect(0, 0, 512, 384)
    ctx.fillStyle = '#3b82f6'
    ctx.font = 'bold 22px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('DICOM TEST IMAGE · 脱敏', 20, 38)
    ctx.fillStyle = '#b9cdef'
    ctx.fillRect(40, 66, 432, 268)
    ;['#9db8e8', '#c3d5f2', '#7fa0dc'].forEach((c, i) => {
      ctx.beginPath()
      ctx.arc(256, 200, 112 - i * 32, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
    })
    ctx.fillStyle = '#5d7fc4'
    ctx.font = '18px sans-serif'
    ctx.fillText('Patient: TEST^PHANTOM · Study: 20261208', 40, 362)
  })
}
