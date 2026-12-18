'use client'

import { useEffect, useRef, useState } from 'react'
import { IconBrandWechat, IconCheck, IconCopy, IconQrcode } from '@tabler/icons-react'

import { SITE } from '@/content/site'

// 微信联系方式：icon 按钮 + 点击弹二维码。
// 二维码图片约定放 public/wechat-qr.png；图片不存在时弹层里显示放置提示，不影响页面其余部分。
// 交互：桌面 = 按钮下方气泡，扫码添加；移动端 = 全屏居中大图，长按识别添加。
// SITE.contact.wechat 填了微信号时，弹层底部显示一键复制（空串则不显示这一行）。
// 注意：二维码 img 不做任何右键/长按拦截，移动端长按识别依赖原生行为。

const QR_SRC = '/wechat-qr.png'
const WECHAT_ID = SITE.contact.wechat
const BTN =
  'flex size-10 items-center justify-center rounded-lg border border-border bg-card text-card-fg transition-colors hover:bg-muted hover:text-muted-fg'

export default function WechatQr() {
  const [open, setOpen] = useState(false)
  const [qrMissing, setQrMissing] = useState(false)
  const [copied, setCopied] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const copyWechat = async () => {
    if (!WECHAT_ID) return
    try {
      await navigator.clipboard.writeText(WECHAT_ID)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // 剪贴板不可用（非安全上下文等）：静默失败，微信号明文可见可手动复制
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="微信二维码"
        aria-expanded={open}
        title="微信二维码"
        onClick={() => setOpen((v) => !v)}
        className={`${BTN} ${open ? 'bg-primary text-primary-fg' : ''}`}
      >
        <IconBrandWechat className="size-5" />
      </button>

      {/* 移动端遮罩：点击关闭 */}
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      {open && (
        <div
          role="dialog"
          aria-label="微信二维码"
          className="absolute left-0 top-12 z-50 flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-4 text-card-fg shadow-lg md:w-64 max-md:fixed max-md:left-1/2 max-md:top-1/2 max-md:w-auto max-md:max-w-[86vw] max-md:-translate-x-1/2 max-md:-translate-y-1/2"
        >
          {qrMissing ? (
            <div className="flex h-40 w-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted text-muted-fg">
              <IconQrcode className="size-6" />
              <span className="text-center text-xs leading-5">
                二维码待放置
                <br />
                public/wechat-qr.png
              </span>
            </div>
          ) : (
            <img
              src={QR_SRC}
              alt="微信二维码"
              className="h-auto w-full rounded-lg bg-background max-md:max-h-[55vh] max-md:w-auto max-md:max-w-[80vw]"
              onError={() => setQrMissing(true)}
            />
          )}
          <span className="font-label text-[0.6875rem] typo-secondary">手机长按识别 · 电脑扫码添加</span>

          {WECHAT_ID && (
            <div className="flex items-center gap-2 border-t border-border pt-3 text-xs typo-secondary">
              <span>微信号：{WECHAT_ID}</span>
              <button
                type="button"
                onClick={copyWechat}
                className="flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-[0.6875rem] text-muted-fg transition-colors hover:text-card-fg"
              >
                {copied ? <IconCheck className="size-3.5" /> : <IconCopy className="size-3.5" />}
                {copied ? '已复制' : '复制'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
