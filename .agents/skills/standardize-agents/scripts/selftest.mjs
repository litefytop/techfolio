#!/usr/bin/env node
/** 自测：在临时目录里搭出各种项目，验证每条规则该报的报、不该报的不报。

    node scripts/selftest.mjs [--keep]

改过 standard.toml、模板或检查逻辑之后运行。它验证四件事：
  1. 合规项目零发现 —— 防误报
  2. 每条规则都至少有一个用例能触发 —— 防漏报，也防规则目录与实现脱节
  3. 标准清单的改法真的生效（[levels] 覆盖、--select 筛选）
  4. 命令行入口的退出码与输出格式
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as checks from "./lib/checks.mjs";
import { Context, exists, isFile, loadStandard, osWalk, fileSuffix } from "./lib/core.mjs";
import * as init from "./lib/init.mjs";

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const STD = loadStandard();
const ENTRY = path.join(SCRIPTS, "agent_stds.mjs");
const FILL = "（已填写）";
const PLACEHOLDER_RE = /<<待填写[^>\n]*>>/g;
const COMMANDS = {   // 填进「常用命令」「测试」两节的真实命令，对应下面 package.json 里的脚本
  ["- 安装依赖：" + FILL]: "- 安装依赖：`pnpm install`",
  ["- 本地开发：" + FILL]: "- 本地开发：`pnpm dev`",
  ["- 构建：" + FILL]: "- 构建：`pnpm run build`",
  ["- 测试：" + FILL]: "- 测试：`pnpm test`",
  ["- 静态检查：" + FILL]: "- 静态检查：`pnpm lint`、`pnpm run typecheck`",
  ["- 改动代码后必须运行：" + FILL]: "- 改动代码后必须运行：`pnpm test`",
};
const DESC = "演示用 skill：当用户提到演示、示例或样例项目时使用。";
// 「# 项目\n\n## 项目简介\n\n中文内容，用的是 GBK 编码。\n」的 GBK 字节：Node 不能编码 GBK，所以预先算好。
const GBK_AGENTS_MD = "2320cfeec4bf0a0a232320cfeec4bfbcf2bde90a0ad6d0cec4c4dac8dda3acd3c3b5c4cac72047424b20b1e0c2eba1a30a";

const join = (root, ...parts) => path.join(root, ...parts);

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function write(file, text, encoding = "utf8") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, encoding);
}

const read = (file) => fs.readFileSync(file, "utf8");
const readBytes = (file) => fs.readFileSync(file);
const remove = (file) => fs.rmSync(file, { force: true });
const removeTree = (dir) => fs.rmSync(dir, { recursive: true, force: true });

function append(file, text) {
  write(file, read(file).replace(/\n+$/, "") + "\n\n" + text.replace(/\n+$/, "") + "\n");
}

/** 目录下的全部文件（相对路径 → 内容），用来比较一次操作前后有没有改动。 */
function snapshot(root) {
  const out = new Map();
  for (const p of listFiles(root)) out.set(path.relative(root, p).split(path.sep).join("/"), readBytes(p));
  return out;
}

function listFiles(root) {
  const out = [];
  for (const [dir, , filenames] of osWalk(root)) {
    for (const name of filenames) out.push(path.join(dir, name));
  }
  return out;
}

const sameSnapshot = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.has(k) && b.get(k).equals(v));

function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.isDirectory()) copyTree(path.join(src, ent.name), path.join(dst, ent.name));
    else fs.copyFileSync(path.join(src, ent.name), path.join(dst, ent.name));
  }
}

/** 在 .agents/skills 下写一个 skill；fields 是 frontmatter 字段。 */
function skill(root, folder, body = "# 标题\n\n做点什么。\n", fields = {}) {
  const lines = ["---", ...Object.entries({ name: folder, ...fields }).map(([k, v]) => `${k}: ${v}`), "---", ""];
  const file = join(root, ".agents/skills", folder, "SKILL.md");
  write(file, lines.join("\n") + body);
  return file;
}

const skillFields = (desc = DESC, extra = {}) => ({ description: desc, ...extra });

/** 建一个指向 target 的目录链接：各 agent 通用的「正本 + 链接」放法。
 * Windows 用 junction（不需要管理员权限，skills CLI 也是这么做的），其它系统用符号链接。 */
function linkDir(target, link) {
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(target, link, process.platform === "win32" ? "junction" : "dir");
}

/** 项目外面的一块地方，用来放「正本在项目外、项目里只有链接」的 skill。 */
function outside(root) {
  const d = join(path.dirname(root), `${path.basename(root)}-outside`);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function linkedSkillWithoutBody(root) {
  write(join(outside(root), "no-body/SKILL.md"), `---\nname: no-body\ndescription: ${DESC}\n---\n\n`);
  linkDir(join(outside(root), "no-body"), join(root, ".agents/skills/no-body"));
}

/** 用脚手架搭一个项目并填掉占位符，得到一个合规项目。 */
function build(root, { fillPlaceholders = true } = {}) {
  fs.mkdirSync(root, { recursive: true });
  const actions = init.plan(root, STD, path.basename(root));
  init.apply(actions, root, false);
  init.applyActions([init.planSkill(root, STD, "demo-skill", DESC, null)], false);
  if (!fillPlaceholders) return root;
  const source = join(root, "AGENTS.md");
  for (const p of listFiles(root)) {
    if (fileSuffix(path.basename(p)).toLowerCase() === ".md") {
      write(p, read(p).replace(PLACEHOLDER_RE, FILL));
    }
  }
  write(join(root, "package.json"), JSON.stringify({ name: path.basename(root), scripts: {
    dev: "vite", build: "vite build", test: "vitest run", lint: "eslint .", typecheck: "tsc --noEmit" } }, null, 2));
  let text = read(source);
  for (const [oldText, newText] of Object.entries(COMMANDS)) text = text.replaceAll(oldText, newText);
  text = text.replace("- `" + FILL + "` — " + FILL, "- `src/` — 源码\n- `tests/` — 测试");
  text = text.replace(/\n+$/, "") + "\n- 密钥通过环境变量注入，例如 `API_KEY=${OPENAI_API_KEY}`，不要写进文件。\n";
  write(source, text);
  return root;
}

const audit = (root, std = null, select = []) => checks.runChecks(new Context(root, std ?? STD, select));
const fired = (ctx) => new Set(ctx.findings.map((f) => f.id));
const show = (ctx) => ctx.findings.map((f) => `      [${f.severity}] ${f.id} ${f.title} (${f.path})`).join("\n") || "      （无发现）";

/** 造一个合规项目。 */
function project(root, options) {
  return build(root, options);
}

/** 把合规项目改造成 agents.md 官网示例那种英文写法 + Makefile 的 Python 项目。 */
function englishPythonProject(root) {
  remove(join(root, "package.json"));
  write(join(root, "Makefile"), "CC=gcc\n\n.PHONY: install build test\n\ninstall:\n\tpip install -e .\n\n"
    + "build:\n\tpython -m build\n\ntest:\n\tpytest\n");
  write(join(root, "pyproject.toml"), "[project]\nname = 'x'\n");
  write(join(root, ".env.example"), "API_KEY=\n");
  write(join(root, "AGENTS.md"), `# Sample Service

## Overview

A small sample service. See [.agents/docs/architecture.md](.agents/docs/architecture.md) for the big picture.

## Setup commands

Install dependencies with \`make install\`, then copy \`.env.example\` to \`.env\`.

\`\`\`bash
make install
make build
\`\`\`

## Code style

Follow the existing style. New modules go under \`src/\`; generated output lands in \`dist/\` and is never committed.
The project metadata lives in \`pyproject.toml\`.

## Testing instructions

Run \`make test\` before every commit. Test files are named \`*_test.py\`, and <name> is the module under test.

## Project structure

- \`src/\` — application code

## Security

Never commit \`.env\`.
`);
}

// ── 用例 ──────────────────────────────────────────────────────────────────────

const AGENTS_MD = (r) => join(r, "AGENTS.md");

// [说明, 搭建函数]：必须零发现。
const CLEAN = [
  ["合规项目", (r) => project(r)],
  ["英文写法 + Makefile 的 Python 项目", (r) => englishPythonProject(project(r))],
  ["带 references/scripts/assets 且全部被引用的 skill", (r) => (project(r),
    write(join(r, ".agents/skills/with-files/scripts/pkg/helper.py"), "x = 1"),   // 包的内部模块：不需要被点名
    write(join(r, ".agents/skills/with-files/scripts/_util.py"), "y = 2"),
    write(join(r, ".agents/skills/with-files/SKILL.md"),
      "---\nname: with-files\ndescription: 带随附文件的 skill：当用户需要处理带随附文件的示例时使用。"
      + "\nlicense: MIT\nallowed-tools: [Read, Grep]\n---\n\n# With files\n\n"
      + "需要细节时读 `references/details.md`；重复性工作运行 `scripts/run.py`；模板在 `assets/template.txt`。\n"),
    write(join(r, ".agents/skills/with-files/references/details.md"), "# 细节\n"),
    write(join(r, ".agents/skills/with-files/scripts/run.py"), "print('ok')\n"),
    write(join(r, ".agents/skills/with-files/assets/template.txt"), "x\n"))],
  ["skill 引用项目根脚本与兄弟技能的 references（两级回退）", (r) => (project(r),
    write(join(r, "scripts/gate.py"), "print('ok')\n"),
    fs.mkdirSync(join(r, ".agents/skills/other/references"), { recursive: true }),
    write(join(r, ".agents/skills/other/references/shared.md"), "# 共享\n"),
    write(join(r, ".agents/skills/other/SKILL.md"), "---\nname: other\ndescription: " + DESC + "\n---\n\n# Other\n\n做点什么。共享法则见 `references/shared.md`。\n"),
    write(join(r, ".agents/skills/cross-ref/SKILL.md"),
      "---\nname: cross-ref\ndescription: " + DESC + "\n---\n\n# Cross ref\n\n"
      + "门禁运行 `scripts/gate.py`；共享法则见 `references/shared.md`。\n"))],
  ["带 metadata 子键的 skill（标准允许的写法）", (r) => (project(r),
    write(join(r, ".agents/skills/with-meta/SKILL.md"),
      "---\nname: with-meta\ndescription: " + DESC + "\nmetadata:\n  author: someone\n  version: \"1.0\""
      + "\n---\n\n# With meta\n\n做点什么。\n"))],
  ["skills 根目录本身不存在", (r) => (project(r), removeTree(join(r, ".agents/skills")))],
  ["同一个 skills 根下两处指向同一个目录（分组目录 + 链接）", (r) => (project(r),
    fs.mkdirSync(join(r, ".agents/skills/group")),
    fs.renameSync(join(r, ".agents/skills/demo-skill"), join(r, ".agents/skills/group/demo-skill")),
    linkDir(join(r, ".agents/skills/group/demo-skill"), join(r, ".agents/skills/demo-skill")))],
  ["正本在项目外，项目里只有指向它的链接", (r) => (project(r),
    copyTree(join(r, ".agents/skills/demo-skill"), join(outside(r), "demo-skill")),
    removeTree(join(r, ".agents/skills")),
    linkDir(join(outside(r), "demo-skill"), join(r, ".agents/skills/demo-skill")))],
];

// [规则, 说明, 改动函数]。改动后目标规则必须触发。
const CASES = [
  ["AGENTS-01", "根目录没有 AGENTS.md", (r) => remove(AGENTS_MD(r))],
  ["AGENTS-02", "文件名是小写的 agents.md", (r) => (remove(AGENTS_MD(r)), write(join(r, "agents.md"), "# x\n"))],
  ["AGENTS-03", "GBK 编码", (r) => write(AGENTS_MD(r), Buffer.from(GBK_AGENTS_MD, "hex"))],
  ["AGENTS-03", "空文件", (r) => write(AGENTS_MD(r), "")],
  ["AGENTS-03", "带 BOM", (r) => write(AGENTS_MD(r), "\ufeff" + read(AGENTS_MD(r)))],
  ["AGENTS-04", "缺少「测试」章节", (r) => write(AGENTS_MD(r), read(AGENTS_MD(r)).replace("## 测试", "## 其它说明"))],
  ["AGENTS-04", "章节只有标题", (r) => append(AGENTS_MD(r), "## 空章节")],
  ["AGENTS-05", "超过 200 行", (r) => append(AGENTS_MD(r), Array.from({ length: 250 }, (_, i) => `- 填充行 ${i}`).join("\n"))],
  ["AGENTS-06", "pnpm run 指向不存在的脚本", (r) => append(AGENTS_MD(r), "- 运行：`pnpm run nope`")],
  ["AGENTS-06", "pm test 但没有 test 脚本", (r) => (write(join(r, "package.json"), '{"scripts": {"dev": "vite"}}'),
    append(AGENTS_MD(r), "- 运行：`npm test`"))],
  ["AGENTS-06", "make 目标不存在", (r) => (write(join(r, "Makefile"), ".PHONY: build\n\nbuild:\n\texit 0\n"),
    append(AGENTS_MD(r), "- 运行：`make deploy`"))],
  ["AGENTS-07", "链接指向不存在的文件", (r) => append(AGENTS_MD(r), "[缺失的文档](.agents/docs/missing.md)")],
  ["AGENTS-08", "行内代码里的文件不存在", (r) => append(AGENTS_MD(r), "详见 `src/missing/feature.ts`")],
  ["SKILL-01", "不成形的目录", (r) => write(join(r, ".agents/skills/stray/notes.md"), "x\n")],
  ["SKILL-02", "文件名是小写的 skill.md", (r) => write(join(r, ".agents/skills/lowercase/skill.md"),
    "---\nname: lowercase\ndescription: " + DESC + "\n---\n\n正文\n")],
  ["SKILL-03", "没有 frontmatter", (r) => write(join(r, ".agents/skills/nofm/SKILL.md"), "# 标题\n\n正文\n")],
  ["SKILL-03", "缺 description", (r) => skill(r, "nodesc")],
  ["SKILL-03", "frontmatter 没有闭合", (r) => write(join(r, ".agents/skills/unclosed/SKILL.md"),
    "---\nname: unclosed\ndescription: " + DESC + "\n\n# 没有第二个 ---\n")],
  ["SKILL-04", "name 里有下划线", (r) => skill(r, "bad_name", undefined, { name: "bad_name", ...skillFields() })],
  ["SKILL-04", "name 与目录名不一致", (r) => skill(r, "folder-name", undefined, { name: "other-name", ...skillFields() })],
  ["SKILL-05", "description 超过 1024 字符", (r) => skill(r, "too-long", undefined, skillFields("说明".repeat(600)))],
  ["SKILL-05", "description 太短", (r) => skill(r, "too-short", undefined, skillFields("太短"))],
  ["SKILL-06", "标准之外的字段", (r) => skill(r, "extra-field", undefined, { context: "fork", ...skillFields() })],
  ["SKILL-06", "compatibility 超过 500 字符", (r) => skill(r, "long-compat", undefined, skillFields(DESC, { compatibility: "需要".repeat(300) }))],
  ["SKILL-06", "metadata 之外的字段下有嵌套键", (r) => write(join(r, ".agents/skills/nested/SKILL.md"),
    "---\nname: nested\ndescription: " + DESC + "\ncompatibility:\n  os: linux\n---\n\n正文\n")],
  ["SKILL-07", "没有正文", (r) => skill(r, "empty-body", "", skillFields())],
  ["SKILL-08", "引用的随附文件不存在", (r) => skill(r, "bad-ref", "# 标题\n\n详见 `references/missing.md`。\n", skillFields())],
  ["SKILL-08", "随附文件没有被引用", (r) => (skill(r, "orphan", undefined, skillFields()),
    write(join(r, ".agents/skills/orphan/scripts/run.py"), "print(1)\n"))],
  ["SKILL-09", "同名 skill 出现在两个位置", (r) => copyTree(join(r, ".agents/skills/demo-skill"), join(r, ".agents/skills/group/demo-skill"))],
  ["SKILL-07", "链接进来的 skill 没有正文（正本在项目外）", linkedSkillWithoutBody],
  ["DOCS-01", "没有 .agents/docs 目录", (r) => removeTree(join(r, ".agents/docs"))],
  ["DOCS-02", "缺少建议的文档", (r) => remove(join(r, ".agents/docs/architecture.md"))],
  ["DOCS-02", "缺少必需的索引", (r) => remove(join(r, ".agents/docs/README.md"))],
  ["DOCS-03", "孤儿文档", (r) => write(join(r, ".agents/docs/orphan.md"), "# 孤儿\n")],
  ["DOCS-04", "文档里的死链", (r) => append(join(r, ".agents/docs/development.md"), "[坏链](nope.md)")],
  ["GEN-01", "刚搭好、还没填占位符", () => {}],
  ["SEC-01", "OpenAI 风格的密钥", (r) => append(AGENTS_MD(r), "- 临时密钥：sk-" + "abcdefghijklmnopqrstuvwxyz0123456789")],
  ["SEC-01", "password 字段的值像真密钥", (r) => append(AGENTS_MD(r), "- password: " + "CorrectHorse" + "Battery9")],
  ["SEC-01", ".agents/mcp.json 里有令牌", (r) => write(join(r, ".agents/mcp.json"), '{"mcpServers": {"x": {"url": "https://example.com", '
    + '"headers": {"Authorization": "Bearer ' + "abcdef1234567890" + 'abcdef1234567890"}}}}')],
  ["SEC-02", "个人机器的绝对路径", (r) => append(AGENTS_MD(r), "- 本机路径：`C:\\Users\\zhangsan\\work\\project`")],
];
// 这些规则在当前文件系统上造不出触发条件。
const CASE_INSENSITIVE_ONLY = new Set(["AGENTS-09"]);

// ── 运行 ──────────────────────────────────────────────────────────────────────

class Runner {
  constructor() {
    this.failed = 0;
    this.passed = 0;
  }

  ok(label) {
    this.passed++;
    console.log(`  ok    ${label}`);
  }

  fail(label, detail = "") {
    this.failed++;
    console.log(`  FAIL  ${label}`);
    for (const line of detail.split("\n")) console.log(`        ${line}`);
  }
}

function caseInsensitiveFs(tmp) {
  const probe = join(tmp, "CaseProbe.txt");
  write(probe, "x");
  const same = exists(join(tmp, "caseprobe.txt"));
  remove(probe);
  return same;
}

/** cli(...args)：跑命令行入口，返回 [退出码, 输出（标准输出 + 标准错误）]。 */
function cli(...args) {
  const p = spawnSync(process.execPath, [ENTRY, ...args], { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  return [p.status, p.stdout.toString("utf8") + p.stderr.toString("utf8")];
}

function runClean(runner, tmp, firedAll) {
  console.log("\n[1] 合规项目必须零发现");
  CLEAN.forEach(([label, make], i) => {
    const root = join(tmp, `clean-${i}`);
    make(root);
    const ctx = audit(root);
    for (const id of fired(ctx)) firedAll.add(id);
    if (ctx.findings.length) runner.fail(label, show(ctx));
    else runner.ok(`${label}（通过 ${ctx.passed.size} 条规则）`);
  });
}

function runCases(runner, tmp, firedAll) {
  console.log("\n[2] 每条规则都要能被触发");
  const hit = new Set();
  CASES.forEach(([rule, label, mutate], i) => {
    const root = join(tmp, `case-${i}`);
    project(root, { fillPlaceholders: rule !== "GEN-01" });
    mutate(root);
    const ctx = audit(root);
    const got = fired(ctx);
    for (const id of got) firedAll.add(id);
    if (!got.has(rule)) {
      runner.fail(`${rule}  ${label} —— 没有触发。实际发现：\n${show(ctx)}`);
      return;
    }
    hit.add(rule);
    // 没给具体标题的发现要退回规则目录里的标题，不能退化成规则编号。
    const bare = [...new Set(ctx.findings.filter((f) => f.title === f.id).map((f) => f.id))];
    if (bare.length) runner.fail(`${rule}  ${label} —— 发现的标题退化成了规则编号：${bare.join(", ")}`);
    else runner.ok(`${rule}  ${label}`);
  });
  return checks.RULES.filter((r) => !hit.has(r.id) && !CASE_INSENSITIVE_ONLY.has(r.id)).map((r) => r.id);
}

function runConfig(runner, tmp) {
  console.log("\n[3] 标准清单的改法要生效");
  let std = structuredClone(STD);
  std.levels = { "GEN-01": "off" };
  let ctx = audit(project(join(tmp, "config-off"), { fillPlaceholders: false }), std);
  if (!fired(ctx).has("GEN-01")) runner.ok("[levels] 把 GEN-01 设为 off 后不再报告");
  else runner.fail("[levels] 把 GEN-01 设为 off 后不再报告", show(ctx));

  std.levels = { "GEN-01": "error" };
  ctx = audit(join(tmp, "config-off"), std);
  const severities = new Set(ctx.findings.filter((f) => f.id === "GEN-01").map((f) => f.severity));
  if (severities.size === 1 && severities.has("error")) runner.ok("[levels] 把 GEN-01 改成 error 后级别变了");
  else runner.fail("[levels] 把 GEN-01 改成 error 后级别变了", show(ctx));

  ctx = audit(project(join(tmp, "config-select")), STD, ["SKILL"]);
  const onlySkill = [...fired(ctx)].every((id) => id.startsWith("SKILL-"));
  if (onlySkill) runner.ok("--select SKILL 只跑 SKILL 规则");
  else runner.fail("--select SKILL 只跑 SKILL 规则", show(ctx));

  const fresh = join(tmp, "config-project");
  fs.mkdirSync(fresh);
  cli("init", fresh);
  write(join(fresh, ".agents/skills/stray/notes.md"), "x\n");   // 触发 SKILL-01：不成形的目录
  const [rc2, out2] = cli("check", fresh, "--select", "SKILL-01");
  write(join(fresh, "standardize-agents.toml"), '[levels]\n"SKILL-01" = "off"\n');
  const [rc3, out3] = cli("check", fresh);
  if (rc2 === 1 && rc3 === 0 && !out3.includes("SKILL-01")) runner.ok("项目级 standardize-agents.toml 覆盖 [levels]");
  else runner.fail("项目级 standardize-agents.toml 覆盖 [levels]", out2 + out3);

  write(join(fresh, "standardize-agents.toml"), '[levels]\nNOPE-01 = "off"\n');
  const [rc, out] = cli("check", fresh);
  if (rc === 2 && out.includes("不存在的规则")) runner.ok("项目级覆盖里写了不存在的规则：退出码 2");
  else runner.fail("项目级覆盖里写了不存在的规则：退出码 2", out);
}

function runCli(runner, tmp) {
  console.log("\n[4] 命令行入口");
  const clean = project(join(tmp, "cli-clean"));
  let [rc, out] = cli("check", clean);
  if (rc === 0) runner.ok("check 合规项目：退出码 0");
  else runner.fail("check 合规项目：退出码 0", out);

  [rc, out] = cli("check", clean, "--format", "json");
  let data = null;
  try {
    data = JSON.parse(out);
  } catch {
    data = null;
  }
  if (rc === 0 && data?.ok === true && data.findings.length === 0 && data.judgment.length) runner.ok("check --format json：可解析，ok=true");
  else runner.fail("check --format json：可解析，ok=true", out.slice(0, 400));

  [rc, out] = cli("check", clean, "--format", "markdown");
  if (rc === 0 && out.startsWith("## standardize-agents 检查")) runner.ok("check --format markdown");
  else runner.fail("check --format markdown", out.slice(0, 200));

  // 按字节读：转成文本会抹平换行，查不出换行问题
  const raw = spawnSync(process.execPath, [ENTRY, "rules", "--format", "markdown"], { encoding: "buffer" }).stdout;
  if (raw.toString("latin1").trimStart().startsWith("# ") && !raw.includes(Buffer.from("\r\n"))) {
    runner.ok("rules --format markdown 重定向到文件时用 LF 换行");
  } else runner.fail("rules --format markdown 重定向到文件时用 LF 换行", JSON.stringify(raw.toString("utf8").slice(0, 80)));

  const bad = project(join(tmp, "cli-bad"));
  remove(join(bad, "AGENTS.md"));
  [rc, out] = cli("check", bad);
  if (rc === 1 && out.includes("AGENTS-01")) runner.ok("check 有错误：退出码 1");
  else runner.fail("check 有错误：退出码 1", out.slice(0, 300));

  [rc, out] = cli("check", join(tmp, "does-not-exist"));
  if (rc === 2) runner.ok("check 目录不存在：退出码 2");
  else runner.fail("check 目录不存在：退出码 2", out);

  const fresh = join(tmp, "cli-fresh");
  fs.mkdirSync(fresh);
  [rc, out] = cli("init", "--dry-run", fresh);
  if (rc === 0 && fs.readdirSync(fresh).length === 0) runner.ok("init --dry-run 不写文件");
  else runner.fail("init --dry-run 不写文件", out);

  const nested = join(tmp, "cli-new", "sub");
  [rc, out] = cli("init", "--dry-run", nested);
  if (rc === 0 && !exists(nested)) runner.ok("init --dry-run：项目目录不存在时也不创建");
  else runner.fail("init --dry-run：项目目录不存在时也不创建", out);

  [rc, out] = cli("init", nested);
  if (rc === 0 && isFile(join(nested, "AGENTS.md"))) runner.ok("init：项目目录不存在时自动创建");
  else runner.fail("init：项目目录不存在时自动创建", out);
  const made = [...snapshot(nested).keys()].sort().join(",");
  const expected = ["AGENTS.md", ".agents/docs/README.md", ".agents/docs/architecture.md", ".agents/docs/development.md", ".agents/docs/conventions.md"].sort().join(",");
  if (rc === 0 && made === expected) runner.ok("init 默认只创建 AGENTS.md 和 .agents/docs/");
  else runner.fail("init 默认只创建 AGENTS.md 和 .agents/docs/", JSON.stringify(made) + out.slice(0, 200));

  cli("init", fresh);
  const before = snapshot(fresh);
  [rc, out] = cli("init", fresh);
  if (rc === 0 && sameSnapshot(before, snapshot(fresh)) && out.includes("已存在，保留")) runner.ok("init 重复执行：已有文件原样保留");
  else runner.fail("init 重复执行：已有文件原样保留", out);

  write(join(fresh, "AGENTS.md"), "# mine\n");
  cli("init", fresh);
  if (readBytes(join(fresh, "AGENTS.md")).equals(Buffer.from("# mine\n"))) runner.ok("init 不覆盖已有的 AGENTS.md");
  else runner.fail("init 不覆盖已有的 AGENTS.md");

  [rc, out] = cli("new-skill", "Bad_Name", fresh);
  if (rc === 2) runner.ok("new-skill 名字不合规：退出码 2");
  else runner.fail("new-skill 名字不合规：退出码 2", out);

  [rc, out] = cli("new-skill", "release-check", fresh, "--description", "发版前检查：当用户提到发版、打包、上线时使用。");
  const ctx = audit(fresh);
  if (rc === 0 && !ctx.findings.some((f) => f.id.startsWith("SKILL-"))) runner.ok("new-skill 生成的 skill 通过全部 SKILL 规则");
  else runner.fail("new-skill 生成的 skill 通过全部 SKILL 规则", show(ctx));
}

// ── 入口 ──────────────────────────────────────────────────────────────────────

const keep = process.argv.includes("--keep");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "standardize-agents-selftest-"));
const runner = new Runner();
const firedAll = new Set();
console.log(`自测目录：${tmp}`);
const caseInsensitive = caseInsensitiveFs(tmp);
if (caseInsensitive) console.log(`文件系统不区分大小写，跳过：${[...CASE_INSENSITIVE_ONLY].join(", ")}`);
try {
  runClean(runner, tmp, firedAll);
  const missing = runCases(runner, tmp, firedAll);
  if (missing.length) runner.fail(`以下规则没有任何用例能触发：${missing.join(", ")}`);
  const unknown = [...firedAll].filter((id) => !Object.hasOwn(checks.RULE_MAP, id));
  if (unknown.length) runner.fail(`发现了规则目录里不存在的规则：${unknown.join(", ")}`);
  runConfig(runner, tmp);
  runCli(runner, tmp);
} finally {
  if (keep) console.log(`临时目录保留在：${tmp}`);
  else removeTree(tmp);
}
console.log(`\n${runner.failed ? "自测失败" : "自测通过"}：${runner.passed} 项通过，${runner.failed} 项失败`);
process.exitCode = runner.failed ? 1 : 0;
