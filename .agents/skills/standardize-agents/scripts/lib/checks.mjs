/** 内置检查规则。`agent_stds.mjs rules` 打印规则清单；references/rules.md 由它生成。

分工：能用文件和文本确定的事实交给这里；需要读懂项目才能判断的，列在 core.JUDGMENT 里交给模型。
 */
import fs from "node:fs";
import path from "node:path";

import {
  charLen, decodeLenient, exactName, exists, gitignoreMatches, inlineCode, isDir, isFile, isUnder, iterFiles, links,
  osError, osWalk, parseFrontmatter, pathKey, WS_CLASS, fileSuffix, readText, realKey, relPosix, samePath, scanMarkdown,
  sectionBodies, shellLines, sorted, splitGitignore, splitLines, splitWs, strip, unquote,
} from "./core.mjs";
import { RULES, RULE_MAP } from "./rules.mjs";

export { RULES, RULE_MAP };   // 规则目录，自测和命令行入口要用

// 永远不进这些目录，即使用户从 standard.toml 的 ignore_dirs 里删掉了它们。
export const HARD_IGNORE = new Set([".git", ".hg", ".svn", "node_modules"]);

const isTable = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const fullMatch = (s) => new RegExp(String.raw`^${s}$`, "u");   // 整串匹配
const lineAt = (text, index) => (text.slice(0, index).match(/\n/g) ?? []).length + 1;

// ── 登记发现 ──────────────────────────────────────────────────────────────────

/** 登记发现；标题、级别、修法缺省取规则目录里的定义。 */
function report(ctx, ruleId, title = null, { severity = null, fix = null, ...rest } = {}) {
  const r = RULE_MAP[ruleId];
  return ctx.add(ruleId, severity || r.severity, title || r.title, { fix: fix || r.fix, ...rest });
}

// ── 项目扫描 ──────────────────────────────────────────────────────────────────

class SkillDir {
  constructor(root, dir, skillMd, variant) {
    this.root = root;            // 所属 skills 根（相对项目根）
    this.path = dir;
    this.skillMd = skillMd;      // 精确名为 SKILL.md 的文件
    this.variant = variant;      // 仅大小写不同的文件名（skill.md 等）
  }
}

class Scan {
  constructor() {
    this.agentsMd = [];
    this.variants = [];    // 仅大小写不同的 AGENTS.md 变体
    this.docsMd = [];
    this.skills = [];
    this.stray = [];       // skills 目录里不成形的目录
    this.config = [];      // 要查密钥和个人路径的文本文件
  }
}

const TEXT_SUFFIXES = new Set([".md", ".toml", ".json", ".yaml", ".yml", ".txt", ".py", ".js", ".mjs", ".cjs", ".ts",
  ".sh", ".ps1", ".cfg", ".ini", ".xml", ".csv", ".env"]);
// 根目录下属于通用协议、要查密钥和个人路径的配置文件。其它 agent 的专属配置不在检查范围内（J-05）。
const ROOT_CONFIG = [".agents/mcp.json"];

/** 目录本身或其子目录里有没有 SKILL.md（含大小写变体）；用来区分分组目录和不成形的目录。 */
function hasSkillMdDeep(dir, seen = new Set()) {
  const real = realKey(dir);
  if (seen.has(real)) return false;
  seen.add(real);
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return false;
  }
  if (names.some((n) => n.toLowerCase() === "skill.md")) return true;
  for (const n of sorted(names)) {
    if (n.startsWith(".") || n === "node_modules") continue;
    const p = path.join(dir, n);
    if (isDir(p) && hasSkillMdDeep(p, seen)) return true;
  }
  return false;
}

/** 发现 skill：目录里有 SKILL.md 就是 skill，否则是分组目录或不成形的目录。
 *
 * 链接到别处的目录照样算：Codex 等会跟随技能目录的符号链接。
 * seen 记走进过的真实目录，链接成环时不会无限递归。
 */
function walkSkills(sc, base, rootRel, seen = new Set()) {
  let names;
  try {
    names = fs.readdirSync(base);
  } catch {
    return;
  }
  const dirs = names.filter((n) => isDir(path.join(base, n))).map((n) => path.join(base, n));
  for (const child of sorted(dirs, (p) => path.basename(p))) {
    const name = path.basename(child);
    if (name.startsWith(".") || name === "node_modules") continue;
    const skillMd = path.join(child, "SKILL.md");
    if (exactName(skillMd)) {
      sc.skills.push(new SkillDir(rootRel, child, skillMd, null));
      continue;
    }
    let variant = null;
    try {
      variant = sorted(fs.readdirSync(child)).find((n) => n.toLowerCase() === "skill.md") ?? null;
      if (variant !== null) variant = path.join(child, variant);
    } catch {
      variant = null;
    }
    if (variant !== null) {
      sc.skills.push(new SkillDir(rootRel, child, null, variant));
    } else if (hasSkillMdDeep(child)) {
      const real = realKey(child);
      if (!seen.has(real)) {
        seen.add(real);
        walkSkills(sc, child, rootRel, seen);
      }
    } else {
      sc.stray.push(child);
    }
  }
}

export function scanProject(ctx) {
  const root = ctx.root;
  const sc = new Scan();
  const docsDir = path.join(root, ctx.std.docs?.dir ?? "docs");
  const skillRoots = (ctx.std.skills?.roots ?? []).map((r) => path.join(root, r));
  const excluded = skillRoots;
  const isText = (p) => TEXT_SUFFIXES.has(fileSuffix(path.basename(p)).toLowerCase());

  for (const [dir, dirnames, filenames] of osWalk(root)) {
    const kept = sorted(dirnames.filter((x) => !ctx.ignore.has(x)));
    dirnames.length = 0;
    dirnames.push(...kept);
    if (!excluded.some((e) => isUnder(dir, e))) {
      if (filenames.includes("AGENTS.md")) sc.agentsMd.push(path.join(dir, "AGENTS.md"));
      else sc.variants.push(...filenames.filter((n) => n.toLowerCase() === "agents.md").map((n) => path.join(dir, n)));
    }
    for (const name of sorted(filenames)) {
      const p = path.join(dir, name);
      if (name.toLowerCase().endsWith(".md") && isUnder(p, docsDir)) sc.docsMd.push(p);
    }
  }

  const seenRoots = new Set();
  for (const base of skillRoots) {
    const key = pathKey(base);
    if (seenRoots.has(key)) continue;
    seenRoots.add(key);
    if (isDir(base)) walkSkills(sc, base, relPosix(root, base));
  }
  for (const s of sc.skills) {
    if (s.skillMd === null) continue;
    sc.config.push(s.skillMd);
    for (const sub of ctx.std.skills?.bundled_dirs ?? []) {
      if (isDir(path.join(s.path, sub))) sc.config.push(...[...iterFiles(path.join(s.path, sub))].filter(isText));
    }
  }

  sc.config.push(...sc.agentsMd, ...sc.docsMd, ...ROOT_CONFIG.map((n) => path.join(root, n)));
  const seenFiles = new Set();
  sc.config = sc.config.filter((p) => {
    const key = pathKey(p);
    if (seenFiles.has(key)) return false;
    seenFiles.add(key);
    return isFile(p);
  });
  return sc;
}

// ── AGENTS.md ─────────────────────────────────────────────────────────────────

function readForCheck(ctx, ruleId, p) {
  let text;
  let problems;
  try {
    [text, problems] = readText(p);
  } catch (e) {
    report(ctx, ruleId, `无法读取 ${relPosix(ctx.root, p)}`, { path: p, detail: osError(e, p) });
    return null;
  }
  if (problems.includes("not-utf8")) {
    report(ctx, ruleId, `${relPosix(ctx.root, p)} 不是 UTF-8 编码`, { path: p });
  } else if (problems.includes("bom")) {
    report(ctx, ruleId, `${relPosix(ctx.root, p)} 开头有 BOM`, { path: p, severity: "warning",
      fix: "用编辑器另存为 UTF-8（无 BOM）。" });
  }
  return text;
}

const PMS = new Set(["npm", "pnpm", "yarn", "bun"]);
const PM_BUILTINS = new Set(["install", "i", "ci", "add", "remove", "rm", "update", "up", "upgrade", "run", "exec", "dlx",
  "init", "link", "unlink", "publish", "pack", "prune", "store", "cache", "config", "set", "get",
  "outdated", "root", "workspace", "ws", "why", "ls", "list", "help", "version", "create", "env"]);
const SCRIPT_ALIASES = new Set(["start", "test"]);   // `pnpm test` 这类写法直接跑同名脚本
const MAKE_LINE_RE = /^([A-Za-z0-9_][^:=#]*?) *(?::+|[+?!-]=|=)/;   // 目标行：build: / a b: / VAR = x

/** 从 start 向上找到项目根为止，第一个叫 names 之一的文件。 */
function nearest(ctx, start, names) {
  let d = start;
  for (;;) {
    for (const n of names) {
      const f = path.join(d, n);
      if (isFile(f)) return f;
    }
    if (samePath(d, ctx.root)) return null;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

function packageScripts(ctx, start) {
  const f = nearest(ctx, start, ["package.json"]);
  if (f === null) return null;
  let data;
  try {
    data = JSON.parse(readText(f)[0]);
  } catch {
    return {};
  }
  const scripts = isTable(data) ? data.scripts : undefined;
  return isTable(scripts) ? scripts : {};
}

function makeTargets(ctx, start) {
  const f = nearest(ctx, start, ["GNUmakefile", "makefile", "Makefile"]);
  if (f === null) return null;
  const targets = new Set();
  for (const ln of splitLines(readText(f)[0])) {
    const m = MAKE_LINE_RE.exec(ln);
    if (m) for (const t of splitWs(m[1])) if (!t.includes("%") && !t.includes("$")) targets.add(t);
  }
  return targets;
}

/** AGENTS-06：行内代码和 shell 代码块里，明确指向某个脚本或 make 目标的命令必须真实存在。
 *
 * 只判定高置信度的写法（`pm run x`、`pm test`、`make x`）。`pnpm vite` 这种不带 run 的写法
 * 可能是在跑 node_modules/.bin 里的可执行文件，无法仅凭 package.json 判断，交给模型（J-01）。
 */
function checkCommands(ctx, p, md) {
  const scripts = packageScripts(ctx, path.dirname(p));
  const targets = makeTargets(ctx, path.dirname(p));
  const candidates = inlineCode(md).filter(([, s]) => s.includes(" ")).concat(shellLines(md));
  for (const [no, cmd] of candidates) {
    if (["$", "<", "{", "*", "`", "=", "\\"].some((c) => cmd.includes(c))) continue;
    for (const seg of cmd.split(/&&|\|\||[;|]/)) {
      const tokens = splitWs(seg);
      if (tokens.length < 2 || !(PMS.has(tokens[0]) || tokens[0] === "make" || tokens[0] === "gmake")) continue;
      let rest = tokens.slice(1);
      if (PMS.has(tokens[0])) {
        const strict = rest[0] === "run";
        if (strict) rest = rest.slice(1);
        if (!rest.length || rest[0].startsWith("-") || PM_BUILTINS.has(rest[0])) continue;
        const name = rest[0];
        if ((strict || SCRIPT_ALIASES.has(name)) && scripts !== null && !Object.hasOwn(scripts, name)) {
          report(ctx, "AGENTS-06", `${relPosix(ctx.root, p)} 第 ${no} 行的命令 \`${tokens.join(" ")}\` 指向不存在的脚本 \`${name}\``, {
            path: p, line: no,
            detail: `最近的 package.json 里没有 scripts.${name}；现有脚本：${sorted(Object.keys(scripts)).join(", ") || "无"}`,
          });
        }
      } else if (!rest.some((t) => t.startsWith("-")) && targets !== null) {
        for (const t of rest) {
          if (!targets.has(t)) {
            report(ctx, "AGENTS-06", `${relPosix(ctx.root, p)} 第 ${no} 行的 make 目标 \`${t}\` 不存在`, {
              path: p, line: no, detail: `Makefile 里现有目标：${sorted([...targets]).join(", ")}`,
            });
          }
        }
      }
    }
  }
}

const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.\-]*:/;

/** Markdown 链接指向的文件必须存在（相对链接；先按本文件所在目录解析，再按项目根）。 */
function checkLinks(ctx, ruleId, p, md) {
  for (const [no, target] of links(md)) {
    const pathPart = unquote(target.split("#", 1)[0]);
    if (!pathPart || SCHEME_RE.test(pathPart) || pathPart.startsWith("//")) continue;
    if (!exists(path.resolve(path.dirname(p), pathPart)) && !exists(path.resolve(ctx.root, pathPart))) {
      report(ctx, ruleId, `${relPosix(ctx.root, p)} 第 ${no} 行的链接指向不存在的文件：${pathPart}`, { path: p, line: no });
    }
  }
}

const FILE_EXTS = new Set(["md", "json", "toml", "yaml", "yml", "txt", "xml", "html", "css", "scss", "csv", "sql", "lock",
  "cfg", "ini", "env", "proto", "tf", "properties", "gradle", "mod", "sum", "sln", "csproj",
  "ts", "tsx", "js", "jsx", "mjs", "cjs", "py", "go", "rs", "java", "kt", "rb", "php", "cs",
  "c", "h", "cpp", "hpp", "sh", "ps1", "bat", "vue", "svelte", "swift", "m", "dart", "lua"]);
const KNOWN_FILES = new Set(["Makefile", "Dockerfile", "Jenkinsfile", "LICENSE", "CMakeLists.txt", "Procfile", "Justfile"]);
// 这些目录里的文件通常是构建产物或本地环境，不在仓库里，不值得报。
const GENERATED_DIRS = new Set(["dist", "build", "out", "output", "tmp", "temp", "coverage", "node_modules", "venv", "target",
  "__pycache__", "generated", ".venv", ".cache", ".next", ".nuxt", ".turbo"]);
// 这些文件名主干通常只是举例，不是真实文件。
const PLACEHOLDER_STEMS = new Set(["xxx", "example", "sample", "foo", "bar", "baz", "your", "todo", "placeholder", "filename"]);

const FILE_TOKEN_RE = fullMatch(String.raw`[\p{L}\p{M}\p{N}_.\-/]+`);   // 像路径的标记：不含空格、反引号、通配符、占位符
const VERSION_LIKE_RE = fullMatch(String.raw`[vV]?\d[\d.]*`);

function looksLikeFile(token) {
  if (!FILE_TOKEN_RE.test(token) || token.startsWith("-") || token.includes("...")) return false;
  const parts = token.replace(/^\.\//, "").split("/");
  const name = parts[parts.length - 1];
  if (KNOWN_FILES.has(name)) return true;
  const dot = name.lastIndexOf(".");
  const stem = dot === -1 ? "" : name.slice(0, dot);
  if (dot === -1 || !stem || stem.startsWith(".") || !FILE_EXTS.has(name.slice(dot + 1))) return false;
  if (VERSION_LIKE_RE.test(name) || PLACEHOLDER_STEMS.has(stem.toLowerCase())) return false;
  return !parts.slice(0, -1).some((part) => GENERATED_DIRS.has(part.toLowerCase()) || part.startsWith("."));
}

/** AGENTS-08：行内代码里看起来像文件路径的标记应当真实存在。只查文件，不查目录。 */
function checkFileRefs(ctx, p, md) {
  for (const [no, token] of inlineCode(md)) {
    if (looksLikeFile(token) && !exists(path.resolve(path.dirname(p), token)) && !exists(path.resolve(ctx.root, token))) {
      report(ctx, "AGENTS-08", `${relPosix(ctx.root, p)} 第 ${no} 行提到的文件不存在：${token}`, { path: p, line: no });
    }
  }
}

function checkAgentsMd(ctx) {
  const sc = ctx.scan;
  const rootFile = path.join(ctx.root, "AGENTS.md");
  const hasRoot = sc.agentsMd.some((p) => samePath(p, rootFile));
  if (hasRoot) ctx.ok("AGENTS-01");
  else report(ctx, "AGENTS-01");
  for (const v of sc.variants) {
    if (exactName(path.join(path.dirname(v), "AGENTS.md"))) {
      report(ctx, "AGENTS-09", `${relPosix(ctx.root, v)} 与同目录的 AGENTS.md 仅大小写不同`, { path: v });
    } else {
      report(ctx, "AGENTS-02", `指令文件名应为 AGENTS.md，而不是 ${path.basename(v)}`, { path: v });
    }
  }

  for (const p of sc.agentsMd) {
    const text = readForCheck(ctx, "AGENTS-03", p);
    if (text === null) continue;
    if (!strip(text)) {
      report(ctx, "AGENTS-03", `${relPosix(ctx.root, p)} 是空文件`, { path: p });
      continue;
    }
    const md = scanMarkdown(text);
    if (samePath(p, rootFile)) {
      checkSections(ctx, p, md);
      checkSize(ctx, p, text);
    }
    checkCommands(ctx, p, md);
    checkLinks(ctx, "AGENTS-07", p, md);
    checkFileRefs(ctx, p, md);
  }

  ctx.settle(["AGENTS-02", "AGENTS-09"]);
  ctx.settle(["AGENTS-03"], sc.agentsMd.length > 0);
  ctx.settle(["AGENTS-04", "AGENTS-05"], hasRoot);
  ctx.settle(["AGENTS-06", "AGENTS-07", "AGENTS-08"], sc.agentsMd.length > 0);
}

function checkSections(ctx, p, md) {
  const heads = md.headings.map((h) => h.text.toLowerCase());
  for (const sec of ctx.std.agents_md?.sections ?? []) {
    const level = sec.level ?? "error";
    if (level === "off") continue;
    const aliases = (sec.aliases ?? []).map((a) => String(a).toLowerCase());
    if (!heads.some((h) => aliases.some((a) => h.includes(a)))) {
      report(ctx, "AGENTS-04", `AGENTS.md 缺少${level !== "error" ? "建议的" : ""}「${sec.label ?? sec.key}」章节`, {
        severity: level, path: p, detail: sec.why ?? "",
        fix: `在 AGENTS.md 里加一个标题，含有以下任一词即可：${(sec.aliases ?? []).slice(0, 4).join("、")}`,
      });
    }
  }
  for (const [h, body] of sectionBodies(md)) {
    if (h.level >= 2 && !body.some((ln) => strip(ln))) {
      report(ctx, "AGENTS-04", `章节「${h.text}」只有标题，没有内容`, { severity: "warning", path: p, line: h.line });
    }
  }
}

function checkSize(ctx, p, text) {
  const lines = splitLines(text);
  const maxLines = Number(ctx.std.agents_md?.max_lines ?? 200);
  const minLines = Number(ctx.std.agents_md?.min_lines ?? 10);
  if (lines.length > maxLines) report(ctx, "AGENTS-05", `AGENTS.md 有 ${lines.length} 行，超过建议上限 ${maxLines} 行`, { path: p });
  if (lines.filter((ln) => strip(ln)).length < minLines) {
    report(ctx, "AGENTS-05", `AGENTS.md 的有效内容不足 ${minLines} 行`, { path: p,
      detail: "太短通常说明项目信息还没写进去。", fix: "把 agent 需要知道的项目事实写进来。" });
  }
}

// ── Skills ────────────────────────────────────────────────────────────────────

const BUNDLED_REF_RE = new RegExp(String.raw`(?:\./)?(references|scripts|assets)/[\p{L}\p{M}\p{N}_.\-]+(?:/[\p{L}\p{M}\p{N}_.\-]+)*`, "gu");

function checkSkills(ctx) {
  for (const d of ctx.scan.stray) {
    report(ctx, "SKILL-01", `${relPosix(ctx.root, d)} 既没有 SKILL.md，也不包含子 skill`, { path: d });
  }
  const names = new Map();
  const checked = new Set();   // 检查过的真实目录
  for (const s of ctx.scan.skills) {
    // 多个位置链接到同一个目录时只有一个 skill：只检查发现顺序里最靠前的那一处，不走链接重复报。
    const real = realKey(s.path);
    if (checked.has(real)) continue;
    checked.add(real);
    const name = checkSkill(ctx, s);
    if (!names.has(name)) names.set(name, []);
    names.get(name).push(s);
  }
  checkDuplicates(ctx, names);
  ctx.settle(["SKILL-01"]);
  ctx.settle(RULES.filter((r) => r.id.startsWith("SKILL-") && r.id !== "SKILL-01").map((r) => r.id), ctx.scan.skills.length > 0);
}

/** 检查一个 skill 目录，返回它的名字（取自 frontmatter，没有则用目录名）。 */
function checkSkill(ctx, s) {
  const scfg = ctx.std.skills;
  const folder = path.basename(s.path);
  const where = relPosix(ctx.root, s.path);
  if (s.skillMd === null) {
    report(ctx, "SKILL-02", `${where} 的文件名应为 SKILL.md，而不是 ${path.basename(s.variant)}`, { path: s.variant });
    return folder;
  }
  const text = readForCheck(ctx, "SKILL-02", s.skillMd);
  if (text === null) return folder;
  const fm = parseFrontmatter(text);
  const name = strip(fm.fields.name ?? "");
  const desc = strip(fm.fields.description ?? "");
  const label = name || folder;

  const missing = ["name", "description"].filter((k) => !strip(fm.fields[k] ?? ""));
  if (fm.error || missing.length || fm.unparsed.length) {
    const what = fm.error === "unclosed" ? "frontmatter 没有用 --- 闭合"
      : fm.error === "missing" ? "文件开头没有 YAML frontmatter"
      : missing.concat(fm.unparsed.length ? ["无法解析的行"] : []).join("、") + " 缺失或无效";
    report(ctx, "SKILL-03", `skill ${label} 的 ${what}`, { path: s.skillMd,
      line: fm.lines.name || fm.lines.description || fm.unparsed[0]?.[0] || null,
      detail: fm.unparsed.map(([no, ln]) => `第 ${no} 行：${strip(ln)}\n`).join("") });
    if (fm.error) return label;
  }

  if (name) {
    const issues = [];
    if (!new RegExp(`^(?:${scfg.name_pattern ?? "^[a-z0-9]+(-[a-z0-9]+)*$"})$`).test(name)) {
      issues.push("只能用小写字母、数字和连字符，不能以连字符开头或结尾");
    }
    if (charLen(name) > Number(scfg.name_max_chars ?? 64)) issues.push(`超过 ${scfg.name_max_chars ?? 64} 个字符`);
    if (name !== folder) issues.push(`与目录名 ${folder} 不一致`);
    if (issues.length) {
      report(ctx, "SKILL-04", `skill 的 name \`${name}\` 不合规`, { path: s.skillMd, line: fm.lines.name ?? null,
        detail: issues.join("；") + "。" });
    }
  }

  if (desc) {
    const n = charLen(desc);
    const top = Number(scfg.description_max_chars ?? 1024);
    if (n > top) {
      report(ctx, "SKILL-05", `skill ${label} 的 description 有 ${n} 个字符，超过标准的上限 ${top}`, { path: s.skillMd,
        line: fm.lines.description ?? null, severity: "error",
        detail: "超过上限不符合 Agent Skills 标准。", fix: "精简 description，细节移入正文。" });
    } else if (n < Number(scfg.description_min_chars ?? 20)) {
      report(ctx, "SKILL-05", `skill ${label} 的 description 只有 ${n} 个字符，太短`, { path: s.skillMd,
        line: fm.lines.description ?? null,
        detail: "模型只凭 description 判断是否调用，太短就没有足够线索。",
        fix: "写清它做什么、用户提到什么时该用它。" });
    }
  }

  const known = new Set(scfg.standard_fields ?? []);
  const unknown = Object.keys(fm.fields).filter((k) => !known.has(k));
  if (unknown.length) {
    report(ctx, "SKILL-06", `skill ${label} 的 frontmatter 有开放标准之外的字段：${unknown.join(", ")}`, { path: s.skillMd,
      line: fm.lines[unknown[0]] ?? null,
      detail: "这些字段不在 Agent Skills 标准里，不认识它们的 agent 会忽略。" });
  }
  // 标准里只有 metadata 是「字符串键到字符串值」的映射，可以带子键；其它字段下出现嵌套都不合标准。
  const nested = Object.keys(fm.nested).filter((k) => k !== "metadata");
  if (nested.length) {
    report(ctx, "SKILL-06", `skill ${label} 的 ${nested.join(", ")} 下有嵌套字段，标准里只有 metadata 可以带子键`,
      { path: s.skillMd, line: fm.nested[nested[0]][0][1] });
  }
  const compatMax = Number(scfg.compatibility_max_chars ?? 500);
  if (charLen(fm.fields.compatibility ?? "") > compatMax) {
    report(ctx, "SKILL-06", `skill ${label} 的 compatibility 超过 ${compatMax} 个字符`, { path: s.skillMd,
      line: fm.lines.compatibility ?? null, severity: "error" });
  }

  const limit = Number(scfg.body_max_lines ?? 500);
  if (!strip(fm.body)) {
    report(ctx, "SKILL-07", `skill ${label} 的 SKILL.md 没有正文`, { path: s.skillMd, severity: "error" });
  } else if (splitLines(fm.body).length > limit) {
    report(ctx, "SKILL-07", `skill ${label} 的正文有 ${splitLines(fm.body).length} 行，超过建议上限 ${limit} 行`,
      { path: s.skillMd, fix: "把细节拆到 references/，在正文里写明何时去读。" });
  }

  const bundledRoots = ctx.scan.skills.filter((x) => x.skillMd).map((x) => x.path);
  for (const ref of sorted(new Set([...text.matchAll(BUNDLED_REF_RE)].map((m) => m[0].replace(/[.,;:]+$/, ""))))) {
    if (exists(path.join(s.path, ref))) continue;
    // 项目根回退：SKILL.md 可以引用项目自己的脚本与文档（门禁脚本通常在项目根 scripts/）。
    if (exists(path.join(ctx.root, ref))) continue;
    // 兄弟技能回退：跨技能引用（「X 技能的 references/…」）按同一相对路径在任意技能目录下找，文件真实存在就不算悬空。
    if (bundledRoots.some((p) => exists(path.join(p, ref)))) continue;
    report(ctx, "SKILL-08", `skill ${label} 引用的随附文件不存在：${ref}`, { path: s.skillMd });
  }
  for (const sub of scfg.bundled_dirs ?? []) {
    const base = path.join(s.path, sub);
    if (!isDir(base)) continue;
    // 只看目录下的第一层文件：脚本包的内部模块、下划线开头的私有文件不需要在正文里点名。
    for (const p of iterFiles(base)) {
      const file = path.basename(p);
      if (path.dirname(p) !== base || file.startsWith("_")) continue;
      const rel = relPosix(s.path, p);
      if (!text.includes(rel) && !text.includes(file)) {
        report(ctx, "SKILL-08", `skill ${label} 的 ${rel} 没有在 SKILL.md 里被引用`, { path: p, severity: "warning" });
      }
    }
  }
  return label;
}

function checkDuplicates(ctx, names) {
  for (const [name, dirs] of sorted([...names.entries()], ([n]) => n)) {
    if (dirs.length < 2) continue;
    report(ctx, "SKILL-09", '同名 skill ' + name + ' 出现在多个位置：' + dirs.map((d) => relPosix(ctx.root, d.path)).join("、"),
      { detail: "有多份同名 skill 时，加载哪一份不确定；位置见 standard.toml 的 [skills].roots。" });
  }
}

// ── docs ──────────────────────────────────────────────────────────────────────

function checkDocs(ctx) {
  const dcfg = ctx.std.docs;
  const sc = ctx.scan;
  const docs = path.join(ctx.root, dcfg?.dir ?? "docs");
  const indexName = dcfg?.index ?? "README.md";
  if (!sc.docsMd.length) {
    report(ctx, "DOCS-01", `${dcfg?.dir ?? "docs"}/ 缺失，或里面没有 Markdown 文档`);
    return;
  }
  ctx.ok("DOCS-01");
  const required = [...(dcfg?.required ?? [])];
  for (const f of new Set(required.concat(dcfg?.recommended ?? []))) {
    if (!isFile(path.join(docs, f))) {
      report(ctx, "DOCS-02", `缺少${required.includes(f) ? "必需" : "建议"}的文档 ${path.basename(docs)}/${f}`,
        { severity: required.includes(f) ? "error" : "warning" });
    }
  }

  const index = path.join(docs, indexName);
  if (isFile(index)) {
    const reach = new Set([realKey(index)]);
    const queue = [index];
    while (queue.length) {
      const cur = queue.pop();
      for (const [, target] of links(scanMarkdown(readText(cur)[0]))) {
        const t = path.resolve(path.dirname(cur), unquote(target.split("#", 1)[0]));
        if (isFile(t) && fileSuffix(path.basename(t)).toLowerCase() === ".md" && isUnder(t, docs) && !reach.has(realKey(t))) {
          reach.add(realKey(t));
          queue.push(t);
        }
      }
    }
    for (const p of sc.docsMd) {
      if (realKey(p) !== realKey(index) && !reach.has(realKey(p))) {
        report(ctx, "DOCS-03", `${relPosix(ctx.root, p)} 无法从 ${path.basename(docs)}/${indexName} 沿链接到达`, { path: p });
      }
    }
  }

  for (const p of sc.docsMd) checkLinks(ctx, "DOCS-04", p, scanMarkdown(readText(p)[0]));

  ctx.settle(RULES.filter((r) => r.id.startsWith("DOCS-") && r.id !== "DOCS-01").map((r) => r.id));
}

// ── 通用 ──────────────────────────────────────────────────────────────────────

// 词边界按 Unicode 的「单词字符」判断。JS 的 \b 只认 ASCII 字母数字，「密钥sk-…」这种中文紧挨着的情况会误判，所以自己写前后断言。
const WORD = String.raw`[\p{L}\p{M}\p{N}_]`;
const B0 = `(?<!${WORD})`;
const B1 = `(?!${WORD})`;
const SECRET_PATTERNS = [
  ["OpenAI / Anthropic 风格的密钥", new RegExp(`${B0}sk-(?:ant-[A-Za-z0-9_-]{20,}|[A-Za-z0-9]{20,})`, "gu")],
  ["GitHub 令牌", new RegExp(`${B0}(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})`, "gu")],
  ["AWS Access Key", new RegExp(`${B0}AKIA[0-9A-Z]{16}${B1}`, "gu")],
  ["Google API Key", new RegExp(`${B0}AIza[0-9A-Za-z_-]{35}`, "gu")],
  ["Slack 令牌", new RegExp(`${B0}xox[baprs]-[A-Za-z0-9-]{10,}`, "gu")],
  ["JWT", new RegExp(`${B0}eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}${B1}`, "gu")],
  ["Bearer 令牌", new RegExp(`${B0}Bearer${WS_CLASS}+[A-Za-z0-9\\-._~+/]{20,}`, "gu")],
];
const ASSIGNED_RE = new RegExp(
  `${B0}([A-Za-z0-9_]*(?:api[_-]?key|secret|token|password|passwd|authorization|access[_-]?key|private[_-]?key)[A-Za-z0-9_]*)`
  + `["']?${WS_CLASS}*[:=]${WS_CLASS}*["']?([A-Za-z0-9+/_\\-=.:~]{12,})`, "giu");
const SECRET_PLACEHOLDERS = ["your", "replace", "example", "xxx", "changeme", "change_me", "placeholder", "todo",
  "dummy", "secret", "token", "password", "apikey", "api_key", "sample", "insert"];
const NOT_IN_USER_DIR = "[^" + WS_CLASS.slice(1, -1) + "\\\\/:\"'`]+";   // 用户目录之后到空白、分隔符、引号为止
// 下面两个用户目录在源码里拆成两段写：否则这条规则会匹配到本文件。
const PERSONAL_PATH_RE = new RegExp(
  "(?<![A-Za-z0-9_./\\\\])(?:[A-Za-z]:[\\\\/]Users[\\\\/]" + NOT_IN_USER_DIR
  + "|/ho" + "me/" + NOT_IN_USER_DIR + "|/Us" + "ers/" + NOT_IN_USER_DIR + ")", "g");

function looksLikeSecret(v) {
  const lower = v.toLowerCase();
  if (v.length < 16 || SECRET_PLACEHOLDERS.some((w) => lower.includes(w))) return false;
  return /\d/.test(v) || v.length >= 32;
}

const mask = (v) => `${v.slice(0, 4)}…（共 ${v.length} 字符）`;

/** 返回 [[行号, 类型, 脱敏后的值]], …]。只报高置信度的命中，并且永远不输出完整的密钥。 */
export function scanSecrets(text) {
  const hits = [];
  for (const [label, rx] of SECRET_PATTERNS) {
    for (const m of text.matchAll(rx)) hits.push([lineAt(text, m.index), label, mask(m[0])]);
  }
  for (const m of text.matchAll(ASSIGNED_RE)) {
    if (looksLikeSecret(m[2])) hits.push([lineAt(text, m.index), `${m[1]} 的值`, mask(m[2])]);
  }
  return hits;
}

/** 个人机器的绝对路径：[[行号, 路径], …]。 */
export function findPersonalPaths(text) {
  return [...text.matchAll(PERSONAL_PATH_RE)].map((m) => [lineAt(text, m.index), m[0]]);
}

function checkGeneric(ctx) {
  const sc = ctx.scan;
  const placeholder = ctx.std.agents_md?.placeholder ?? "<<待填写";
  const scaffolded = sc.agentsMd.concat(sc.docsMd, sc.skills.filter((s) => s.skillMd).map((s) => s.skillMd));
  for (const p of scaffolded) {
    let text;
    try {
      text = readText(p)[0];
    } catch {
      continue;
    }
    splitLines(text).forEach((ln, i) => {
      if (ln.includes(placeholder)) {
        report(ctx, "GEN-01", `${relPosix(ctx.root, p)} 第 ${i + 1} 行还有脚手架占位符`, { path: p, line: i + 1,
          detail: Array.from(strip(ln)).slice(0, 120).join("") });
      }
    });
  }
  ctx.settle(["GEN-01"], scaffolded.length > 0);

  const seen = new Set();
  for (const p of sc.config) {
    let data;
    try {
      if (fs.statSync(p).size > 2 * 1024 * 1024) continue;
      data = fs.readFileSync(p);
    } catch {
      continue;
    }
    if (data.subarray(0, 8192).includes(0)) continue;
    const text = decodeLenient(data);
    for (const [no, kind, masked] of scanSecrets(text)) {
      const key = JSON.stringify([p, kind, no]);
      if (seen.has(key)) continue;
      seen.add(key);
      report(ctx, "SEC-01", `${relPosix(ctx.root, p)} 第 ${no} 行有疑似密钥：${kind}，${masked}`, { path: p, line: no });
    }
    for (const [no, found] of findPersonalPaths(text)) {
      const key = JSON.stringify([p, found, 0]);
      if (seen.has(key)) continue;
      seen.add(key);
      report(ctx, "SEC-02", `${relPosix(ctx.root, p)} 里有个人机器的绝对路径：${found}`, { path: p, line: no });
    }
  }
  ctx.settle(["SEC-01", "SEC-02"], sc.config.length > 0);
}

// ── 入口 ──────────────────────────────────────────────────────────────────────

/** 对一个项目跑完全部规则。 */
export function runChecks(ctx) {
  ctx.ignore = new Set([...HARD_IGNORE, ...(ctx.std.paths?.ignore_dirs ?? [])]);
  ctx.scan = scanProject(ctx);
  checkAgentsMd(ctx);
  checkSkills(ctx);
  checkDocs(ctx);
  checkGeneric(ctx);
  Object.assign(ctx.info, summaryInfo(ctx));
  return ctx;
}

export function summaryInfo(ctx) {
  return {
    mode: isFile(path.join(ctx.root, "AGENTS.md")) ? "agents-md-source" : "missing",
    skills: new Set(ctx.scan.skills.map((s) => realKey(s.path))).size,
  };
}
