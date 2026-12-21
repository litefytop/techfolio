#!/usr/bin/env node
// 把独立技能仓库（默认 ../agent-skills，可用 SKILLS_REPO_DIR 覆盖）里 content/skills.ts 已登记的技能
// 快照到 content/agent-skills/，供 /skills/[id]/ 的「在线预览」在构建期读取。
// 技术集仓库不手工编辑 content/agent-skills/：改技能在 agent-skills 仓库改完推送后，回这里跑 npm run sync:skills。
// 用法：node scripts/sync-skills.mjs [--dry-run]

import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SOURCE_REPO = process.env.SKILLS_REPO_DIR
  ? path.resolve(process.env.SKILLS_REPO_DIR)
  : path.resolve(ROOT, '..', 'agent-skills')
const SOURCE_DIR = path.join(SOURCE_REPO, '.agents', 'skills')
const DEST_DIR = path.join(ROOT, 'content', 'agent-skills')
const SKILLS_TS = path.join(ROOT, 'content', 'skills.ts')
const DRY_RUN = process.argv.includes('--dry-run')
const IGNORE = new Set(['.DS_Store', 'Thumbs.db'])

function fail(msg) {
  console.error(`[sync-skills] ${msg}`)
  process.exit(1)
}

if (!fs.existsSync(SOURCE_DIR)) fail(`找不到技能源目录：${SOURCE_DIR}（可用 SKILLS_REPO_DIR 指定 agent-skills 仓库位置）`)

// 从 content/skills.ts 里取已登记的技能 id，只快照这些技能
const skillsTs = fs.readFileSync(SKILLS_TS, 'utf8')
const ids = [...skillsTs.matchAll(/^\s*id:\s*'([a-z0-9-]+)'/gm)].map((m) => m[1])
if (ids.length === 0) fail('content/skills.ts 里没有读到任何技能 id')

function copyDir(src, dest, rel = '') {
  fs.mkdirSync(dest, { recursive: true })
  let count = 0
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      count += copyDir(s, d, rel ? `${rel}/${entry.name}` : entry.name)
    } else if (entry.isFile()) {
      if (!DRY_RUN) fs.copyFileSync(s, d)
      count += 1
    }
  }
  return count
}

const missing = ids.filter((id) => !fs.existsSync(path.join(SOURCE_DIR, id)))
if (missing.length > 0) fail(`源仓库缺少这些技能目录：${missing.join(', ')}（${SOURCE_DIR}）`)

if (!DRY_RUN) {
  fs.rmSync(DEST_DIR, { recursive: true, force: true })
  fs.mkdirSync(DEST_DIR, { recursive: true })
}

const total = { files: 0 }
for (const id of ids) {
  const n = copyDir(path.join(SOURCE_DIR, id), path.join(DEST_DIR, id))
  total.files += n
  console.log(`  ${id}: ${n} 个文件`)
}
console.log(
  `[sync-skills] ${DRY_RUN ? '将复制' : '已同步'} ${ids.length} 个技能 / ${total.files} 个文件：${path.relative(ROOT, SOURCE_DIR)} → ${path.relative(ROOT, DEST_DIR)}`,
)