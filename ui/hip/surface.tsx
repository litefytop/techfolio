'use client'

import type { ReactNode } from 'react'
import { cx } from './cx'

// ---- 卡片：白底描边圆角容器，可带标题行与右侧附加内容 ----

export interface CardProps {
  title?: ReactNode
  /** 标题行右侧（如按钮 / 计数） */
  extra?: ReactNode
  className?: string
  children?: ReactNode
}

export function Card({ title, extra, className, children }: CardProps) {
  return (
    <section className={cx('hip-card', className)}>
      {(title !== undefined || extra !== undefined) && (
        <header className="hip-card-head">
          <span>{title}</span>
          {extra}
        </header>
      )}
      {children}
    </section>
  )
}

// ---- 工具条：横向可折行的一组操作 / 筛选控件 ----

export function Toolbar({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('hip-toolbar', className)}>{children}</div>
}

/** 把工具条后面的控件推到右侧（`flex: 1` 的占位） */
export function ToolbarSpacer() {
  return <span className="hip-toolbar-spacer" aria-hidden="true" />
}

/** 筛选条容器：白底描边卡片，内部底对齐排列 Field / SearchInput / Button */
export function FilterBar({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('hip-filter', className)}>{children}</div>
}

/** 计数小字（如「共 18 条」） */
export function Count({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cx('hip-count', className)}>{children}</span>
}

/** 提示小字 */
export function Hint({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cx('hip-hint', className)}>{children}</p>
}

/** 空状态文案 */
export function Empty({ className, children }: { className?: string; children?: ReactNode }) {
  return <p className={cx('hip-empty', className)}>{children ?? '暂无数据'}</p>
}

// ---- 状态标签 ----

export type TagTone = 'info' | 'ok' | 'warn' | 'danger' | 'mute' | 'primary'

export interface TagProps {
  tone?: TagTone
  className?: string
  children: ReactNode
}

export function Tag({ tone = 'mute', className, children }: TagProps) {
  return <span className={cx('hip-chip', tone, className)}>{children}</span>
}