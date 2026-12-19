'use client'

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { cx } from './cx'

// ---- 字段壳：标签 + 必填星号 + 控件 ----

export interface FieldProps {
  label: ReactNode
  required?: boolean
  htmlFor?: string
  className?: string
  children: ReactNode
}

export function Field({ label, required, htmlFor, className, children }: FieldProps) {
  return (
    <label className={cx('hip-field', className)} htmlFor={htmlFor}>
      <span>
        {label}
        {required && <i> *</i>}
      </span>
      {children}
    </label>
  )
}

// ---- 输入框 ----

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  inputSize?: 'md' | 'sm'
}

export function Input({ inputSize = 'md', className, ...rest }: InputProps) {
  return <input className={cx('hip-input', inputSize === 'sm' && 'sm', className)} {...rest} />
}

// ---- 文本域 ----

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('hip-tarea', className)} {...rest} />
}

// ---- 下拉选择（原生 select，套用输入框皮肤；如需自绘面板可另做） ----

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('hip-input', className)} {...rest}>
      {children}
    </select>
  )
}

// ---- 搜索框（图标 + 输入） ----

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'className'> {
  value: string
  onValueChange: (value: string) => void
  /** 输入框宽度（px），缺省 160 */
  width?: number
  placeholder?: string
  className?: string
}

export function SearchInput({
  value,
  onValueChange,
  width = 160,
  placeholder = '搜索…',
  className,
  ...rest
}: SearchInputProps) {
  return (
    <label className={cx('hip-search', className)}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        style={{ width }}
        onChange={(e) => onValueChange(e.target.value)}
        {...rest}
      />
    </label>
  )
}

// ---- 复选框 ----

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> {
  label: ReactNode
  className?: string
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx('hip-check', className)}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  )
}