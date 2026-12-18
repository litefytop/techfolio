#!/usr/bin/env node
/** check-blueprint：校验源代码文件的蓝图已存在。blueprint-writing 技能的开工门禁。

    node check-blueprint.mjs <源文件路径...> [--root <项目根>]

    蓝图路径按固定规则拼凑：.agents/docs/blueprints/<源文件相对目录>/<源文件名去扩展名>.md，
    即蓝图路径镜像源文件路径，只换根目录与后缀（app/ui/x/button.tsx → .agents/docs/blueprints/app/ui/x/button.md；
    项目根文件 → .agents/docs/blueprints/<文件名>.md）。
    所有项目统一、零参数规则，与创建侧 new-blueprint.mjs 同源，互为闭环。
    只做存在性校验，不做任何语义判断；支持一次传多个源文件，
    任一蓝图缺失即退出码 1，并列出全部缺失项（不逐个停）。
    豁免域（源文件存在但免蓝图，逐条 skip）：app/demos/、app/generated/、
    app/ui/components/icon-*.tsx——demo 与生成件不写蓝图（用户定 2026-12-13）。
    转正进项目 scripts/ 后可在 CI 或 prebuild 的门禁链里调用。

    零第三方依赖，需要 Node.js 18+。
 */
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

// 豁免域（用户定 2026-12-13）：demo、生成代码与自动生成的图标件免蓝图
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
