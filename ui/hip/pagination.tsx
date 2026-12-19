'use client'

import { cx } from './cx'

export interface PaginationProps {
  page: number
  totalPages: number
  pageSize: number
  /** 「每页 N 条」可选值，缺省 [10, 20, 50] */
  options?: number[]
  /** 左侧摘要文案（如「共 18 条」） */
  summary?: string
  onPage: (page: number) => void
  onSize?: (size: number) => void
  className?: string
}

/** 分页条：右对齐，左侧摘要 + 每页条数 + ‹ 页码/总页数 ›（来自 PACS / LIS 列表页） */
export function Pagination({
  page,
  totalPages,
  pageSize,
  options = [10, 20, 50],
  summary,
  onPage,
  onSize,
  className,
}: PaginationProps) {
  const safe = Math.min(Math.max(1, page), Math.max(1, totalPages))
  return (
    <div className={cx('hip-pgn', className)}>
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
            <option key={n} value={n}>
              {n}
            </option>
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