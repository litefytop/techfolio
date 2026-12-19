'use client'

import type { ReactNode } from 'react'
import { cx } from './cx'

// ---- 表格容器：白底描边圆角 + 横向滚动，直接包原生 <table> ----

export interface TableProps {
  children: ReactNode
  /** 外层滚动容器 class */
  wrapperClassName?: string
  /** table 本体 class */
  className?: string
}

export function Table({ children, wrapperClassName, className }: TableProps) {
  return (
    <div className={cx('hip-tablewrap', wrapperClassName)}>
      <table className={cx('hip-table', className)}>{children}</table>
    </div>
  )
}

/** 表格空数据行：`<tfoot>`/`<tbody>` 里放一行居中灰字 */
export function TableEmpty({ colSpan, children = '暂无数据' }: { colSpan: number; children?: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="hip-emptycell">
        {children}
      </td>
    </tr>
  )
}

// ---- 数据表格：列配置驱动，适合列表页快速搭建 ----

export type DataTableAlign = 'left' | 'center' | 'right'

export interface DataTableColumn<T> {
  key: string
  header: ReactNode
  cell: (row: T, index: number) => ReactNode
  align?: DataTableAlign
  /** 列宽（px / % / 任意 CSS 长度） */
  width?: number | string
  headClassName?: string
  cellClassName?: string
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  /** 行主键，用于选中态与 React key */
  rowKey: (row: T, index: number) => string | number
  /** 空数据文案（ReactNode），缺省「暂无数据」 */
  empty?: ReactNode
  /** 当前高亮行的主键 */
  pickedKey?: string | number | null
  onRowClick?: (row: T, index: number) => void
  wrapperClassName?: string
  tableClassName?: string
  'aria-label'?: string
}

function alignClass(align?: DataTableAlign): string | undefined {
  if (align === 'center') return 'is-center'
  if (align === 'right') return 'is-right'
  return undefined
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = '暂无数据',
  pickedKey,
  onRowClick,
  wrapperClassName,
  tableClassName,
  'aria-label': ariaLabel,
}: DataTableProps<T>) {
  return (
    <Table wrapperClassName={wrapperClassName} className={tableClassName}>
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              scope="col"
              className={cx(alignClass(col.align), col.headClassName)}
              style={col.width !== undefined ? { width: col.width } : undefined}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody aria-label={ariaLabel}>
        {rows.length === 0 ? (
          <TableEmpty colSpan={columns.length}>{empty}</TableEmpty>
        ) : (
          rows.map((row, index) => {
            const key = rowKey(row, index)
            const picked = pickedKey != null && pickedKey === key
            return (
              <tr
                key={key}
                className={cx(onRowClick && 'is-clickable', picked && 'is-picked')}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cx(alignClass(col.align), col.cellClassName)}
                    style={col.width !== undefined ? { width: col.width } : undefined}
                  >
                    {col.cell(row, index)}
                  </td>
                ))}
              </tr>
            )
          })
        )}
      </tbody>
    </Table>
  )
}