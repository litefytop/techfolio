import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseToml, TomlError } from "./toml.mjs";

export { TomlError };

export const MIN_NODE = 18;
export const SKILL_ROOT = path.resolve(fileURLToPath(new URL("../../", import.meta.url)));
export const STANDARD_PATH = path.join(SKILL_ROOT, "standard.toml");
export const TEMPLATES_DIR = path.join(SKILL_ROOT, "assets", "templates");

export const IS_WINDOWS = process.platform === "win32";

export const JUDGMENT = [
  ["J-01", "AGENTS.md 写的是否属实",
   "对照 package.json、Makefile、pyproject.toml、CI 配置，确认命令、路径、约定与仓库现状一致。"
   + "脚本只核对了几类命令，其余要靠阅读。AGENTS.md 链接到 README.md 的地方，核对那一节确实存在、内容是最新的。"],
  ["J-02", "有没有漏掉隐性约定",
   "从 lint / format 配置、CI 工作流、目录结构、近期提交信息里能看出来、但 AGENTS.md 没写的约定。"],
  ["J-03", "skill 的 description 能否可靠触发",
   "只看 description，设想用户会怎么提出相关需求：模型能否据此在该用的时候调用？"
   + "「做什么、何时用」是否一开始就写清楚了？"],
  ["J-04", ".agents/docs/ 是否过时",
   "架构、开发指南、约定与代码现状是否一致；有没有在讲已经不存在的东西。"],
  ["J-05", "有没有脚本识别不了的敏感信息",
   "内网地址、账号、客户信息、未公开的计划等。"],
];

export class ToolError extends Error {
  constructor(message) {
    super(message);
    this.name = "ToolError";
  }
}


export function loadStandard(file) {
  const p = file || STANDARD_PATH;
  let text;
  try {
    text = fs.readFileSync(p, "utf8");
  } catch (e) {
    if (e.code === "ENOENT") throw new ToolError(`找不到标准清单：${p}`);
    throw e;
  }
  try {
    return parseToml(text);
  } catch (e) {
    if (e instanceof TomlError) throw new ToolError(`标准清单不是合法的 TOML：${p}\n${e.message}`);
    throw e;
  }
}


export class Finding {
  constructor(id, severity, title, detail = "", path = "", line = null, fix = "") {
    this.id = id;
    this.severity = severity;
    this.title = title;
    this.detail = detail;
    this.path = path;
    this.line = line;
    this.fix = fix;
  }

  toDict() {
    const d = { id: this.id, severity: this.severity, title: this.title };
    if (this.detail) d.detail = this.detail;
    if (this.path) d.path = this.path;
    if (this.line) d.line = this.line;
    if (this.fix) d.fix = this.fix;
    return d;
  }
}

export class Context {
  constructor(root, std, select = []) {
    this.root = root;
    this.std = std;
    this.select = select;
    this.findings = [];
    this.passed = new Set();
    this.info = {};
    this.ignore = new Set();
    this.scan = null;
  }

  wanted(ruleId) {
    return !this.select.length || this.select.some((prefix) => ruleId.startsWith(prefix));
  }

  disabled(ruleId) {
    return !this.wanted(ruleId) || (this.std.levels ?? {})[ruleId] === "off";
  }

  add(ruleId, defaultSeverity, title = null, { detail = "", path = null, line = null, fix = null } = {}) {
    if (this.disabled(ruleId)) return false;
    const level = (this.std.levels ?? {})[ruleId] ?? defaultSeverity;
    this.findings.push(new Finding(ruleId, level, title || ruleId, detail,
      path ? relPosix(this.root, path) : "", line, fix || ""));
    return true;
  }

  ok(ruleId) {
    if (!this.disabled(ruleId)) this.passed.add(ruleId);
  }

  has(ruleId) {
    return this.findings.some((f) => f.id === ruleId);
  }

  settle(ruleIds, applicable = true) {
    if (!applicable) return;
    for (const ruleId of ruleIds) {
      if (!this.has(ruleId)) this.ok(ruleId);
    }
  }

  count(severity) {
    return this.findings.filter((f) => f.severity === severity).length;
  }
}


const WS = String.raw`\t\n\x0b\x0c\r\x1c-\x1f\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000`;
const S = `[${WS}]`;
export const WS_CLASS = S;
const LEAD_WS = new RegExp(`^${S}+`);
const TRAIL_WS = new RegExp(`${S}+$`);
const WS_RUN = new RegExp(`${S}+`);
export const strip = (s) => s.replace(LEAD_WS, "").replace(TRAIL_WS, "");
export const splitWs = (s) => (strip(s) === "" ? [] : strip(s).split(WS_RUN));

const LINE_BREAK = /\r\n|[\n\r\v\f\x1c\x1d\x1e\u0085\u2028\u2029]/;
export function splitLines(s) {
  if (s === "") return [];
  const parts = s.split(LINE_BREAK);
  if (parts[parts.length - 1] === "") parts.pop();
  return parts;
}

export const charLen = (s) => Array.from(s).length;

export function cmpStrings(a, b) {
  const x = Array.from(a);
  const y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0) - y[i].codePointAt(0);
    if (d !== 0) return d;
  }
  return x.length - y.length;
}
export const sorted = (items, key = (x) => x) => [...items].sort((a, b) => cmpStrings(key(a), key(b)));

export function tomlStr(v) {
  return typeof v === "string" ? v : JSON.stringify(v) ?? String(v);
}


const toPosix = (p) => p.split(path.sep).join("/");

export function relPosix(root, p) {
  const given = String(p);
  if (!path.isAbsolute(given)) return toPosix(given);
  const rel = path.relative(root, given);
  const outside = rel.split(/[\\/]/)[0] === ".." || path.isAbsolute(rel);
  return outside ? toPosix(path.resolve(given)) : toPosix(rel);
}

export function realKey(p) {
  try {
    const real = fs.realpathSync.native(p);
    return IS_WINDOWS ? real.toLowerCase() : real;
  } catch {
    const abs = path.resolve(p);
    return IS_WINDOWS ? abs.toLowerCase() : abs;
  }
}

const normalized = (p) => (IS_WINDOWS ? path.resolve(p).toLowerCase() : path.resolve(p));

export const pathKey = (p) => normalized(p);

export const samePath = (a, b) => pathKey(a) === pathKey(b);

export function isUnder(p, d) {
  const a = normalized(p);
  const b = normalized(d);
  return a === b || a.startsWith(b.endsWith(path.sep) ? b : b + path.sep);
}

const ERRNO_TEXT = {
  EPERM: [1, "Operation not permitted"], ENOENT: [2, "No such file or directory"],
  EACCES: [13, "Permission denied"], ENOTDIR: [20, "Not a directory"], EISDIR: [21, "Is a directory"],
};

export function osError(e, p) {
  let code = e.code;
  if (code === "EISDIR" && IS_WINDOWS) code = "EACCES";
  const known = ERRNO_TEXT[code];
  if (!known) return `${e.code ?? "文件系统错误"}：${e.message}`;
  return `[Errno ${known[0]}] ${known[1]}: '${String(p).replace(/\\/g, "\\\\")}'`;
}

export function exists(p) {
  try {
    fs.statSync(p);
    return true;
  } catch {
    return false;
  }
}
export function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}
export function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function exactName(file) {
  try {
    return fs.readdirSync(path.dirname(file)).includes(path.basename(file));
  } catch {
    return false;
  }
}

export function fileSuffix(name) {
  const i = name.lastIndexOf(".");
  return i > 0 && i < name.length - 1 ? name.slice(i) : "";
}

export function unquote(s) {
  if (!s.includes("%")) return s;
  const parts = s.split("%");
  let out = parts[0];
  let bytes = null;
  const flush = () => {
    if (bytes) out += lenientUtf8.decode(Uint8Array.from(bytes));
    bytes = null;
  };
  for (const part of parts.slice(1)) {
    const hex = part.slice(0, 2);
    if (/^[0-9a-fA-F]+$/.test(hex)) {
      (bytes ??= []).push(parseInt(hex, 16));
      if (part.length > 2) {
        flush();
        out += part.slice(2);
      }
    } else {
      flush();
      out += "%" + part;
    }
  }
  flush();
  return out;
}


const strictUtf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const lenientUtf8 = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true });

export const decodeLenient = (data) => lenientUtf8.decode(data);

export function readText(file) {
  const raw = fs.readFileSync(file);
  let data = raw;
  const problems = [];
  if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
    data = raw.subarray(3);
    problems.push("bom");
  }
  try {
    return [strictUtf8.decode(data), problems];
  } catch {
    return [lenientUtf8.decode(data), [...problems, "not-utf8"]];
  }
}

function* walkDir(dir, rootKey, seen) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const dirnames = [];
  const filenames = [];
  const links = [];
  for (const ent of entries) {
    if (ent.isDirectory()) {
      dirnames.push(ent.name);
    } else if (ent.isFile()) {
      filenames.push(ent.name);
    } else {
      let st;
      try {
        st = fs.statSync(path.join(dir, ent.name));
      } catch {
        filenames.push(ent.name);
        continue;
      }
      if (st.isDirectory()) {
        dirnames.push(ent.name);
        links.push(ent.name);
      } else {
        filenames.push(ent.name);
      }
    }
  }
  yield [dir, dirnames, filenames];
  for (const name of [...dirnames]) {
    const full = path.join(dir, name);
    if (links.includes(name)) {
      const key = realKey(full);
      if (!key.startsWith(rootKey + path.sep) || seen.has(key)) continue;
      seen.add(key);
    }
    yield* walkDir(full, rootKey, seen);
  }
}

export function* osWalk(top) {
  const rootKey = realKey(top);
  yield* walkDir(top, rootKey, new Set([rootKey]));
}

export function* iterFiles(root, ignore = new Set(), maxBytes = null) {
  for (const [dir, dirnames, filenames] of osWalk(root)) {
    const kept = sorted(dirnames.filter((d) => !ignore.has(d)));
    dirnames.length = 0;
    dirnames.push(...kept);
    for (const name of sorted(filenames)) {
      const p = path.join(dir, name);
      try {
        if (maxBytes === null || fs.statSync(p).size <= maxBytes) yield p;
      } catch {
        continue;
      }
    }
  }
}


const HEADING_RE = new RegExp(`^ {0,3}(#{1,6})${S}+(.*?)${S}*#*${S}*$`);
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const SPAN_RE = /(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)/g;
const LINK_RE = new RegExp(String.raw`!?\[(?:[^\]\\]|\\.)*\]\(` + `${S}*<?([^()${WS}<>]+)>?(?:${S}+(?:"[^"]*"|'[^']*'))?${S}*\\)`, "g");
const SHELL_LANGS = new Set(["sh", "bash", "zsh", "shell", "console", "shellsession", "cmd", "bat", "powershell", "ps", "ps1"]);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function scanMarkdown(text) {
  const headings = [];
  const fences = [];
  const prose = [];
  const lines = splitLines(text);
  let i = 0;
  while (i < lines.length) {
    const no = i + 1;
    const ln = lines[i];
    const m = FENCE_OPEN_RE.exec(ln);
    if (m) {
      const run = m[1];
      const close = new RegExp(`^ {0,3}${escapeRe(run[0])}{${run.length},}${S}*$`);
      const body = [];
      i += 1;
      while (i < lines.length && !close.test(lines[i])) {
        body.push([i + 1, lines[i]]);
        i += 1;
      }
      fences.push({ lang: strip(m[2]).toLowerCase(), lines: body });
      i += 1;
      continue;
    }
    const h = HEADING_RE.exec(ln);
    if (h) headings.push({ level: h[1].length, text: strip(h[2]), line: no });
    prose.push([no, ln]);
    i += 1;
  }
  return { headings, fences, prose };
}

export function inlineCode(md) {
  const out = [];
  for (const [no, ln] of md.prose) {
    for (const m of ln.matchAll(SPAN_RE)) out.push([no, m[2]]);
  }
  return out;
}

export function links(md) {
  const out = [];
  for (const [no, ln] of md.prose) {
    for (const m of ln.matchAll(LINK_RE)) out.push([no, m[1]]);
  }
  return out;
}

export function shellLines(md) {
  const out = [];
  for (const f of md.fences) {
    if (!SHELL_LANGS.has(splitWs(f.lang)[0] ?? "")) continue;
    for (const [no, ln] of f.lines) {
      let s = strip(ln);
      for (const prompt of ["$ ", "> "]) {
        if (s.startsWith(prompt)) s = strip(s.slice(prompt.length));
      }
      if (s && !s.startsWith("#")) out.push([no, s]);
    }
  }
  return out;
}

export function sectionBodies(md) {
  const out = [];
  for (let i = 0; i < md.headings.length; i++) {
    const h = md.headings[i];
    const next = md.headings.slice(i + 1).find((n) => n.level <= h.level);
    const end = next ? next.line : 10 ** 9;
    out.push([h, md.prose.filter(([no]) => h.line < no && no < end).map(([, ln]) => ln)]);
  }
  return out;
}


const FM_KEY_RE = new RegExp(`^([A-Za-z0-9_][A-Za-z0-9_.\\-]*)${S}*:(.*)$`);
const FM_CLOSE_RE = new RegExp(`^-{3,}${S}*$`);
const FM_BLOCK = new Set([">", "|", ">-", "|-", ">+", "|+"]);
const FM_COMMENT = new RegExp(`${S}+#`);
const leadingSpaces = (s) => s.length - s.replace(/^ +/, "").length;
const dict = () => Object.create(null);

function foldBlock(raw, folded) {
  const lines = raw.map((ln) => strip(ln));
  if (!folded) return strip(lines.join("\n"));
  const out = [];
  let para = [];
  for (const ln of lines) {
    if (ln) {
      para.push(ln);
    } else {
      out.push(para.join(" "));
      para = [];
    }
  }
  out.push(para.join(" "));
  return strip(out.filter((p) => p).join("\n"));
}

function scalar(s) {
  if (s.startsWith("{")) return "";
  if (s.startsWith("[")) return s;
  if (s.length >= 2 && (s[0] === '"' || s[0] === "'") && s[0] === s[s.length - 1]) {
    const inner = s.slice(1, -1);
    return strip(s[0] === '"' ? inner.replace(/\\(["\\/])/g, "$1") : inner.replaceAll("''", "'"));
  }
  const m = FM_COMMENT.exec(s);
  return strip(m ? s.slice(0, m.index) : s);
}

export function parseFrontmatter(text) {
  const lines = splitLines(text);
  const fm = { fields: dict(), lines: dict(), nested: dict(), unparsed: [], body: "", error: null };
  if (!lines.length || strip(lines[0].replace(/^\ufeff+/, "")) !== "---") {
    fm.error = "missing";
    fm.body = text;
    return fm;
  }
  const end = lines.findIndex((ln, i) => i > 0 && FM_CLOSE_RE.test(ln));
  if (end === -1) {
    fm.error = "unclosed";
    return fm;
  }
  fm.body = lines.slice(end + 1).join("\n");

  let parent = null;
  let i = 1;
  while (i < end) {
    const no = i + 1;
    const ln = lines[i];
    i += 1;
    const stripped = strip(ln);
    if (!stripped || stripped.startsWith("#")) continue;
    const indent = leadingSpaces(ln);
    if (indent > 0) {
      const m = FM_KEY_RE.exec(stripped);
      if (parent !== null && m) {
        (fm.nested[parent] ??= []).push([m[1], no]);
      } else if (parent === null || !stripped.startsWith("- ")) {
        fm.unparsed.push([no, ln]);
      }
      continue;
    }
    const m = FM_KEY_RE.exec(ln);
    if (!m) {
      fm.unparsed.push([no, ln]);
      parent = null;
      continue;
    }
    const key = m[1];
    const rest = strip(m[2]);
    parent = key;
    fm.lines[key] = no;
    if (FM_BLOCK.has(rest)) {
      const raw = [];
      while (i < end && (!strip(lines[i]) || leadingSpaces(lines[i]) > indent)) {
        raw.push(lines[i]);
        i += 1;
      }
      fm.fields[key] = foldBlock(raw, rest.includes(">"));
    } else {
      fm.fields[key] = scalar(rest);
    }
  }
  return fm;
}


export function splitGitignore(text, start, end) {
  const own = [];
  const block = [];
  let inside = false;
  for (const ln of splitLines(text)) {
    const s = ln.replace(TRAIL_WS, "");
    if (strip(s) === start) inside = true;
    else if (strip(s) === end) inside = false;
    else if (s && !s.startsWith("#")) (inside ? block : own).push(s);
  }
  return [own, block];
}

function fnmatchPattern(pat) {
  let re = "";
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === "*") {
      if (!re.endsWith(".*")) re += ".*";
    } else if (c === "?") {
      re += ".";
    } else if (c === "[") {
      let j = i + 1;
      if (j < pat.length && pat[j] === "!") j++;
      if (j < pat.length && pat[j] === "]") j++;
      while (j < pat.length && pat[j] !== "]") j++;
      if (j >= pat.length) {
        re += "\\[";
        continue;
      }
      let stuff = pat.slice(i + 1, j);
      i = j;
      if (!stuff) {
        re += "(?!)";
      } else if (stuff === "!") {
        re += ".";
      } else {
        if (!stuff.includes("-")) stuff = stuff.replaceAll("\\", "\\\\");
        if (stuff[0] === "!") stuff = "^" + stuff.slice(1);
        else if (stuff[0] === "^") stuff = "\\" + stuff;
        re += `[${stuff}]`;
      }
    } else {
      re += escapeRe(c);
    }
  }
  return re;
}

const fnmatchCache = new Map();
function fnmatchCase(name, pat) {
  let re = fnmatchCache.get(pat);
  if (!re) {
    re = new RegExp(`^(?:${fnmatchPattern(pat)})$`, "s");
    fnmatchCache.set(pat, re);
  }
  return re.test(name);
}

function matchEntry(p, e) {
  const dirOnly = e.endsWith("/");
  e = e.replace(/^\/+|\/+$/g, "");
  if (e.includes("/")) {
    if (fnmatchCase(p, e)) return true;
    return dirOnly && p.startsWith(e + "/");
  }
  const name = p.includes("/") ? p.slice(p.lastIndexOf("/") + 1) : p;
  if (fnmatchCase(name, e)) return true;
  return dirOnly && p.split("/").slice(0, -1).some((part) => fnmatchCase(part, e));
}

export function gitignoreMatches(p, entries) {
  p = p.replace(/^\/+|\/+$/g, "");
  let hit = false;
  for (const e of entries) {
    const neg = e.startsWith("!");
    if (matchEntry(p, neg ? e.slice(1) : e)) hit = !neg;
  }
  return hit;
}
