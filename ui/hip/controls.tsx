'use client'

import type { ReactNode } from 'react'
import { cx } from './cx'

// ---- 分段选择（2–5 个互斥选项，整条等高） ----

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  disabled?: boolean
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (next: T) => void
  /** 撑满父容器宽度 */
  full?: boolean
  ariaLabel?: string
  className?: string
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  full,
  ariaLabel,
  className,
}: SegmentedProps<T>) {
  return (
    <div className={cx('hip-seg', full && 'full', className)} role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={o.disabled}
          aria-pressed={o.value === value}
          className={o.value === value ? 'is-on' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---- 页签（白底胶囊，来自 LIS 模板编辑器的五页签） ----

export interface TabItem<T extends string> {
  key: T
  label: ReactNode
  disabled?: boolean
}

export interface TabsProps<T extends string> {
  tabs: TabItem<T>[]
  value: T
  onChange: (next: T) => void
  ariaLabel?: string
  className?: string
}

export function Tabs<T extends string>({ tabs, value, onChange, ariaLabel, className }: TabsProps<T>) {
  return (
    <div className={cx('hip-tabs', className)} role="tablist" aria-label={ariaLabel}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={t.key === value}
          disabled={t.disabled}
          className={t.key === value ? 'is-on' : undefined}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

// ---- 滑块（标签 + 当前值 + range） ----

export interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  /** 显示在数值后的单位，如 mm / px / % */
  unit?: string
  disabled?: boolean
  onChange: (next: number) => void
  className?: string
}

export function Slider({ label, value, min, max, step = 1, unit = '', disabled, onChange, className }: SliderProps) {
  return (
    <label className={cx('hip-field hip-slider', className)}>
      <span>
        {label}
        <b>
          {value}
          {unit}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

// ---- 数字步进器（− / 数值 / +，来自 PACS 打印模板设计器的属性面板） ----

export interface NumberStepperProps {
  label: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
}

export function NumberStepper({ label, value, onChange, min = 0, max = 300, step = 1, className }: NumberStepperProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v * 100) / 100))
  return (
    <div className={cx('hip-numstep', className)}>
      <span className="hip-numstep-label">{label}</span>
      <div className="hip-numctl">
        <button type="button" aria-label={`${label} 减少`} disabled={value <= min} onClick={() => onChange(clamp(value - step))}>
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
        <button type="button" aria-label={`${label} 增加`} disabled={value >= max} onClick={() => onChange(clamp(value + step))}>
          +
        </button>
      </div>
    </div>
  )
}