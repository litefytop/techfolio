// 能力预检模块（/ 的 CTA 与两个展厅首帧共用，蓝图 04.4.5）
// 2.5D 展厅：SVG + CSS transform，无 WebGL 依赖，supported 即可运行；
// 3D 展厅：额外要求 webgl 检测通过。网络 / 设备内存为参考项（提示性降级，不强制拦截）。

export interface Capability {
  supported: boolean
  webgl: boolean
  saveData: boolean
  slow: boolean
  lowMemory: boolean
  /** 移动端（触摸为主的窄屏设备）：沙盘/3D 不支持，入口隐藏并引导回简历 */
  mobile: boolean
}

/** 移动端判定：触摸优先 + 窄屏（同时满足才判移动，避免触屏笔记本被误伤） */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false
  const narrow = window.innerWidth <= 820
  const touch = (navigator.maxTouchPoints ?? 0) > 0 || /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent)
  return narrow && touch
}

export function detectCapability(): Capability {
  let supported = true
  try {
    supported = typeof CSS !== 'undefined' && (CSS.supports ? CSS.supports('transform', 'translateX(0px)') : true)
  } catch {
    supported = true
  }

  // WebGL 检测（仅 3D 展厅需要；创建离屏 canvas 探测，几乎零成本）
  let webgl = false
  try {
    const canvas = document.createElement('canvas')
    webgl = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    webgl = false
  }

  const result: Capability = { supported, webgl, saveData: false, slow: false, lowMemory: false, mobile: isMobileDevice() }

  // 网络状况（可用则参考）
  const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (conn) {
    result.saveData = !!conn.saveData
    result.slow = !!conn.effectiveType && /2g/.test(conn.effectiveType)
  }

  // 设备内存（可用则参考，单位 GB）
  const dm = (navigator as unknown as { deviceMemory?: number }).deviceMemory
  if (dm && dm < 4) result.lowMemory = true

  return result
}
