#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let root = process.cwd();
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--root") root = path.resolve(args[++i]);
  else files.push(args[i]);
}

const fail = (msg) => {
  console.error("错误：" + msg);
  process.exit(2);
};

if (!files.length) fail("用法：node check-blueprint.mjs <源文件路径...> [--root <项目根>]");

const EXEMPT = [
  (p) => p.startsWith("app/demos/"),
  (p) => p.startsWith("app/generated/"),
  (p) => /^app\/ui\/components\/icon-[\w-]+\.(tsx|ts)$/.test(p),
];

const missing = [];
const skipped = [];
for (const f of files) {
  const abs = path.resolve(root, f);
  const relFromRoot = path.relative(root, abs).split(path.sep).join("/");
  if (!fs.existsSync(abs)) {
    fail(`源文件不存在：${f}`);
  }
  if (EXEMPT.some((m) => m(relFromRoot))) {
    skipped.push(f);
    continue;
  }
  const moduleName = path.basename(abs, path.extname(abs));
  const relDir = path.dirname(path.relative(root, abs));
  const target = relDir === "."
    ? path.join(root, ".agents", "docs", "blueprints", `${moduleName}.md`)
    : path.join(root, ".agents", "docs", "blueprints", relDir, `${moduleName}.md`);
  const rel = path.relative(root, target)
    .split(path.sep).join("/");
  if (fs.existsSync(path.join(root, rel))) console.log(`ok    ${f} → ${rel}`);
  else missing.push(`${f} → ${rel}`);
}
for (const s of skipped) console.log(`skip  ${s}（豁免域）`);


if (missing.length) {
  console.error(`缺失 ${missing.length} 份蓝图（蓝图先行：开工前蓝图必须已定稿）：`);
  for (const m of missing) console.error(`  缺  ${m}`);
  console.error("补蓝图：node <技能目录>/scripts/new-blueprint.mjs <目标代码文件路径>");
  process.exit(1);
}
