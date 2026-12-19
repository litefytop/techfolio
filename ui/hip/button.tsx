'use client'

import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'ghost' | 'danger'
export type ButtonSize = 'md' | 'sm'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 实心主按钮（默认）/ 白底描边 / 危险操作 */
  variant?: ButtonVariant
  size?: ButtonSize
}

/** 按钮：跨 PACS / LIS demo 使用最多的 `hip-btn` 控件 */
export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('hip-btn', variant !== 'primary' && variant, size === 'sm' && 'sm', className)}
      {...rest}
    />
  )
}

export type LinkButtonVariant = 'default' | 'subtle' | 'danger'

export interface LinkButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 强调色文字链（默认）/ 中性灰文字（subtle）/ 危险操作（danger） */
  variant?: LinkButtonVariant
}

/** 文字链按钮：表格行内操作列常用的 `hip-linkbtn` */
export function LinkButton({ variant = 'default', className, type = 'button', ...rest }: LinkButtonProps) {
  return (
    <button
      type={type}
      className={cx('hip-linkbtn', variant !== 'default' && variant, className)}
      {...rest}
    />
  )
}