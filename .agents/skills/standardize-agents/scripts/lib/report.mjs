/** 检查结果的几种输出（终端文本、Markdown、JSON），以及规则清单的输出。 */
import { cmpStrings, JUDGMENT, splitLines, strip } from "./core.mjs";
import { RULES, RULE_MAP } from "./rules.mjs";

export const MODE_LABELS = {
  "agents-md-source": "AGENTS.md 手写",
  "missing": "没有根 AGENTS.md",
};
const SEV_TEXT = { error: "错误", warning: "警告", info: "提示" };
const SEV_TAG = { error: "[E]", warning: "[W]", info: "[I]" };
const SEV_ORDER = { error: 0, warning: 1, info: 2 };
const MAX_PER_RULE = 8;   // 同一条规则在终端里最多列这么多处，其余只报数量

export const isOk = (ctx) => ctx.count("error") === 0;

/** 规则编号 → [前缀, 序号]，用来给规则排序。 */
function ruleKey(ruleId) {
  const at = ruleId.lastIndexOf("-");
  return [ruleId.slice(0, at), Number(ruleId.slice(at + 1))];
}

function compareKeys(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    return typeof a[i] === "string" ? cmpStrings(a[i], b[i]) : a[i] < b[i] ? -1 : 1;
  }
  return 0;
}

/** 按规则编号排序：先比前缀，再比序号。 */
export function byRuleId(ids) {
  return [...ids].sort((x, y) => compareKeys(ruleKey(x), ruleKey(y)));
}

/** 发现的输出顺序：级别、规则编号、位置、行号。 */
export function sortedFindings(ctx) {
  return [...ctx.findings].sort((f, g) => compareKeys(
    [SEV_ORDER[f.severity], ...ruleKey(f.id), f.path, f.line || 0],
    [SEV_ORDER[g.severity], ...ruleKey(g.id), g.path, g.line || 0]));
}

function headline(ctx) {
  const info = ctx.info;
  const mode = info.mode === undefined ? "未知" : MODE_LABELS[info.mode] ?? info.mode;
  const parts = [`模式：${mode}`];
  if (info.skills) parts.push(`项目 skill：${info.skills} 个`);
  return parts.join(" ｜ ");
}

function counts(ctx) {
  return `错误 ${ctx.count("error")} · 警告 ${ctx.count("warning")} · 提示 ${ctx.count("info")}`
    + ` ｜ 通过 ${ctx.passed.size} 条规则`;
}

function verdict(ctx) {
  if (!isOk(ctx)) return "不通过";
  return ctx.findings.length ? "通过（有警告或提示）" : "通过";
}

export function textReport(ctx, version) {
  const out = [`standardize-agents ${version} · ${ctx.root}`, headline(ctx), `结果：${verdict(ctx)} —— ${counts(ctx)}`, ""];
  const findings = sortedFindings(ctx);
  if (!findings.length) out.push("没有发现问题。");
  const grouped = new Map();
  for (const f of findings) {
    if (!grouped.has(f.id)) grouped.set(f.id, []);
    grouped.get(f.id).push(f);
  }
  let section = null;
  for (const [rid, items] of grouped) {
    const sev = items[0].severity;
    if (sev !== section) {
      out.push("", SEV_TEXT[sev]);
      section = sev;
    }
    const rule = RULE_MAP[rid];
    out.push(`  ${SEV_TAG[sev]} ${rid}  ${rule.title}` + (items.length > 1 ? `（${items.length} 处）` : ""));
    // 同一条规则里的发现轻重不同时（比如必需的章节和建议的章节），给每一条标上级别。
    const mixed = new Set(items.map((f) => f.severity)).size > 1;
    let lastFix = null;
    for (const f of items.slice(0, MAX_PER_RULE)) {
      const tag = mixed ? `${SEV_TAG[f.severity]} ` : "";
      if (f.title !== rule.title) out.push(`      ${tag}${f.title}`);
      else if (f.path) out.push(`      ${tag}位置：${f.path}` + (f.line ? ` 第 ${f.line} 行` : ""));
      for (const line of splitLines(f.detail)) out.push(`      ${line}`);
      if (f.fix && f.fix !== lastFix) {
        out.push(`      → ${f.fix}`);
        lastFix = f.fix;
      }
    }
    if (items.length > MAX_PER_RULE) {
      out.push(`      … 另有 ${items.length - MAX_PER_RULE} 处未列出（--format json 查看全部）`);
    }
  }
  out.push("", "需要模型判断（脚本查不了）：");
  for (const [jid, title] of JUDGMENT) out.push(`  ${jid}  ${title}`);
  return out.join("\n");
}

const cell = (s) => strip(s.replaceAll("|", "\\|").replaceAll("\n", "<br>")) || " ";

export function markdownReport(ctx, version) {
  const out = [`## standardize-agents 检查：${verdict(ctx)}`, "",
    `项目：\`${ctx.root}\` ｜ ${headline(ctx)} ｜ ${counts(ctx)}`, ""];
  const findings = sortedFindings(ctx);
  if (findings.length) {
    out.push("| 级别 | 规则 | 位置 | 问题 | 处理 |", "| --- | --- | --- | --- | --- |");
    for (const f of findings) {
      const where = f.path + (f.line ? ` 第 ${f.line} 行` : "");
      out.push(`| ${SEV_TEXT[f.severity]} | ${f.id} | ${cell(where)} | `
        + `${cell(f.title + (f.detail ? "：" + f.detail : ""))} | ${cell(f.fix)} |`);
    }
  } else {
    out.push("没有发现问题。");
  }
  out.push("", "### 需要模型判断", "");
  for (const [jid, title, how] of JUDGMENT) out.push(`- **${jid} ${title}**：${how}`);
  return out.join("\n") + "\n";
}

export function jsonReport(ctx, version) {
  return {
    tool: "standardize-agents",
    version,
    project: String(ctx.root),
    ok: isOk(ctx),
    mode: ctx.info.mode ?? null,
    summary: {
      error: ctx.count("error"), warning: ctx.count("warning"), info: ctx.count("info"), passed: ctx.passed.size,
    },
    passed_rules: byRuleId([...ctx.passed]),
    findings: sortedFindings(ctx).map((f) => f.toDict()),
    judgment: JUDGMENT.map(([id, title, how]) => ({ id, title, how })),
  };
}

// ── 规则清单 ──────────────────────────────────────────────────────────────────

function areas() {
  return [...new Set(RULES.map((r) => r.area))];
}

export function rulesJson() {
  return RULES.map((r) => ({ id: r.id, severity: r.severity, area: r.area, title: r.title, why: r.why, fix: r.fix }));
}

export function rulesText() {
  const out = [];
  for (const area of areas()) {
    out.push(area);
    for (const r of RULES) {
      if (r.area === area) out.push(`  [${SEV_TAG[r.severity][1]}] ${r.id}  ${r.title}`);
    }
    out.push("");
  }
  return strip(out.join("\n"));
}

export function rulesMarkdown() {
  const out = ["# 规则清单", "",
    "由 `agent_stds.mjs rules --format markdown` 生成，不要手改。规则目录在 `scripts/lib/rules.mjs`，"
    + "判断逻辑在 `scripts/lib/checks.mjs`，级别在 `standard.toml` 的 `[levels]`。", "",
    "级别：**error** 不通过 ｜ **warning** 应该修 ｜ **info** 知悉即可。"
    + "级别可在 `standard.toml` 的 `[levels]` 里按规则覆盖，设为 `off` 可关闭。", ""];
  for (const area of areas()) {
    out.push(`## ${area}`, "", "| 规则 | 级别 | 含义 | 依据 | 怎么修 |", "| --- | --- | --- | --- | --- |");
    for (const r of RULES) {
      if (r.area === area) out.push(`| \`${r.id}\` | ${r.severity} | ${cell(r.title)} | ${cell(r.why)} | ${cell(r.fix)} |`);
    }
    out.push("");
  }
  return out.join("\n");
}
