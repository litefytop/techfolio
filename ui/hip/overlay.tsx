'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './cx'
import { Button, type ButtonVariant, type ButtonSize } from './button'

// ---- 弹窗（居中卡片 + 右上角图标关闭；Portal 到 body，遮罩 fixed 铺满视口） ----

export interface DialogProps {
  title: string
  onClose: () => void
  /** 卡片最大宽度（px），缺省 520 */
  width?: number
  /** 底部按钮行（右对齐）；不传则不渲染 `.hip-modal-foot` */
  footer?: ReactNode
  /** 点击遮罩是否关闭，缺省 true */
  closeOnBackdrop?: boolean
  className?: string
  children: ReactNode
}

export function Dialog({ title, onClose, width, footer, closeOnBackdrop = true, className, children }: DialogProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // ESC 关闭 + 打开期间锁背景滚动
  useEffect(() => {
    if (!mounted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [mounted, onClose])

  if (!mounted) return null

  const node = (
    <div
      className="hip-modal-root"
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        className={cx('hip-modal', className)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={width ? { maxWidth: width } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hip-modal-head">
          <h5>{title}</h5>
          <button type="button" className="hip-x" onClick={onClose} aria-label="关闭弹窗">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="hip-modal-body">{children}</div>
        {footer && <div className="hip-modal-foot">{footer}</div>}
      </div>
    </div>
  )

  return createPortal(node, document.body)
}

// ---- 轻提示：const [toast, showToast] = useToast() ----

export function useToast(duration = 3200): [ReactNode, (text: string) => void] {
  const [msg, setMsg] = useState('')
  const timer = useRef<number | null>(null)

  const show = useCallback(
    (text: string) => {
      setMsg(text)
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setMsg(''), duration)
    },
    [duration],
  )

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const node = msg ? (
    <p className="hip-toast" role="status">
      {msg}
    </p>
  ) : null

  return [node, show]
}

// ---- 下拉菜单（触发器按钮 + 点击空白收起 + ESC 收起） ----

export interface DropdownMenuItem {
  key: string
  label: ReactNode
  icon?: ReactNode
  danger?: boolean
  disabled?: boolean
  onSelect?: () => void
}

export interface DropdownMenuProps {
  /** 触发器按钮文案 */
  label: ReactNode
  items: DropdownMenuItem[]
  triggerVariant?: ButtonVariant
  triggerSize?: ButtonSize
  /** 面板对齐方向，缺省左侧对齐 */
  align?: 'left' | 'right'
  ariaLabel?: string
  className?: string
}

export function DropdownMenu({
  label,
  items,
  triggerVariant = 'ghost',
  triggerSize = 'md',
  align = 'left',
  ariaLabel,
  className,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className={cx('hip-menu-wrap', className)}>
      <Button
        variant={triggerVariant}
        size={triggerSize}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </Button>
      {open && (
        <>
          <div className="hip-menu-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className={cx('hip-menu', align === 'right' && 'is-right')} role="menu" aria-label={ariaLabel}>
            {items.map((it) => (
              <button
                key={it.key}
                type="button"
                role="menuitem"
                disabled={it.disabled}
                className={cx(it.danger && 'is-danger')}
                onClick={() => {
                  setOpen(false)
                  it.onSelect?.()
                }}
              >
                {it.icon}
                {it.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}