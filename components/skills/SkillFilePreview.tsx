'use client'

import { useMemo, useState } from 'react'
import { IconChevronRight, IconFileCode, IconFileText, IconFolder, IconFolderOpen } from '@tabler/icons-react'
import { cn } from '@/ui/litefy/utils'

import type { SkillPreviewFile } from '@/lib/skills'

// 技能在线预览（只读）：上方文件树列出技能目录结构（文件夹可折叠，默认全部展开），
// 点哪个文件，下方就显示哪个。所有 Markdown 都在构建期预渲染成 HTML，代码为等宽原文；
// 运行时零请求、不执行任何技能脚本。

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

interface TreeDir {
  type: 'dir'
  name: string
  path: string
  children: TreeNode[]
}

interface TreeFile {
  type: 'file'
  name: string
  path: string
  file: SkillPreviewFile
}

type TreeNode = TreeDir | TreeFile

/** 把扁平的相对路径列表拼成目录树：文件夹在前、文件在后，各自按名字排序 */
function buildTree(files: SkillPreviewFile[]): TreeNode[] {
  const root: TreeNode[] = []
  const dirMap = new Map<string, TreeDir>()

  const ensureDir = (segments: string[]): TreeNode[] => {
    let list = root
    let acc = ''
    for (const seg of segments) {
      acc = acc ? `${acc}/${seg}` : seg
      let dir = dirMap.get(acc)
      if (!dir) {
        dir = { type: 'dir', name: seg, path: acc, children: [] }
        dirMap.set(acc, dir)
        list.push(dir)
      }
      list = dir.children
    }
    return list
  }

  for (const file of files) {
    const segments = file.path.split('/')
    const name = segments.pop() ?? file.path
    const parent = ensureDir(segments)
    parent.push({ type: 'file', name, path: file.path, file })
  }

  const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
    const sorted = [...nodes].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    for (const n of sorted) {
      if (n.type === 'dir') sortNodes(n.children)
    }
    return sorted
  }

  return sortNodes(root)
}

function countFiles(node: TreeDir): number {
  return node.children.reduce((sum, c) => sum + (c.type === 'file' ? 1 : countFiles(c)), 0)
}

export default function SkillFilePreview({ files }: { files: SkillPreviewFile[] }) {
  const [activePath, setActivePath] = useState(files[0]?.path ?? '')
  const active = files.find((f) => f.path === activePath) ?? files[0]

  // 默认全部展开；点文件夹标题折叠 / 展开
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const tree = useMemo(() => buildTree(files), [files])

  const toggleDir = (path: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  if (!active) {
    return (
      <div className="card bg-muted p-6 text-sm typo-secondary">
        暂时没有可预览的文件（先在工作区运行 npm run sync:skills 同步技能快照）。
      </div>
    )
  }

  const renderNodes = (nodes: TreeNode[], depth: number) =>
    nodes.map((node) => {
      if (node.type === 'dir') {
        const isOpen = !collapsed.has(node.path)
        return (
          <li key={node.path} className="min-w-0">
            <button
              type="button"
              onClick={() => toggleDir(node.path)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs leading-5 text-muted-fg transition-colors hover:bg-muted/60 hover:text-foreground"
              style={{ paddingLeft: `${depth * 16 + 12}px` }}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <IconChevronRight
                  className={cn('size-3.5 shrink-0 transition-transform', isOpen && 'rotate-90')}
                />
                {isOpen ? (
                  <IconFolderOpen className="size-3.5 shrink-0" />
                ) : (
                  <IconFolder className="size-3.5 shrink-0" />
                )}
                <span className="truncate font-mono">{node.name}</span>
              </span>
              <span className="shrink-0 font-label text-[0.625rem] typo-secondary">{countFiles(node)} 个文件</span>
            </button>
            {isOpen ? <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{renderNodes(node.children, depth + 1)}</ul> : null}
          </li>
        )
      }

      const isActive = node.path === active.path
      return (
        <li key={node.path} className="min-w-0">
          <button
            type="button"
            onClick={() => setActivePath(node.path)}
            aria-pressed={isActive}
            className={cn(
              'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs leading-5 transition-colors',
              isActive ? 'bg-muted text-foreground' : 'text-muted-fg hover:bg-muted/60 hover:text-foreground',
            )}
            style={{ paddingLeft: `${depth * 16 + 12 + 20}px` }}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {node.file.kind === 'markdown' ? (
                <IconFileText className="size-3.5 shrink-0" />
              ) : (
                <IconFileCode className="size-3.5 shrink-0" />
              )}
              <span className="truncate font-mono">{node.name}</span>
            </span>
            <span className="shrink-0 font-label text-[0.625rem] typo-secondary">{formatSize(node.file.size)}</span>
          </button>
        </li>
      )
    })

  return (
    <div className="flex flex-col gap-4">
      {/* 文件浏览器：树形目录 */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <span className="font-label text-[0.6875rem] typo-secondary">文件浏览器</span>
          <span className="font-label text-[0.6875rem] typo-secondary">{files.length} 个文件</span>
        </div>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-2">{renderNodes(tree, 0)}</ul>
      </div>

      {/* 只读预览：内容在构建期生成，只读展示 */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <span className="truncate font-mono text-xs">{active.path}</span>
          <span className="shrink-0 font-label text-[0.6875rem] typo-secondary">只读预览</span>
        </div>
        <div className="max-h-[38rem] overflow-auto p-5">
          {active.kind === 'markdown' ? (
            <article className="note-body" dangerouslySetInnerHTML={{ __html: active.html ?? '' }} />
          ) : (
            <pre className="m-0 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-xs leading-6 text-foreground">
              <code>{active.text ?? ''}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}