import fs from "node:fs";
import path from "node:path";

import { exists, readText, relPosix, TEMPLATES_DIR, ToolError } from "./core.mjs";

export const DEFAULT_SKILL_DESCRIPTION = "<<待填写: 这个 skill 做什么、什么时候用。把触发场景写在前面>>";

export class Action {
  constructor(filePath, content, status, note = "") {
    this.path = filePath;
    this.content = content;
    this.status = status;
    this.note = note;
    this.changed = false;
  }
}

const tpl = (name) => fs.readFileSync(path.join(TEMPLATES_DIR, name), "utf8").replace(/\r\n/g, "\n");

function render(name, values) {
  let text = tpl(name);
  for (const [k, v] of Object.entries(values)) text = text.replaceAll(`{{${k}}}`, v);
  return text;
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
}

function existing(file) {
  try {
    return readText(file)[0];
  } catch {
    return null;
  }
}

export function plan(root, std, name) {
  const docs = std.docs;
  const docsDir = docs.dir ?? "docs";
  const placeholder = std.agents_md.placeholder ?? "<<待填写";

  const docsFiles = [...new Set([docs.index ?? "README.md", ...(docs.required ?? []), ...(docs.recommended ?? [])])];
  const contents = [];
  for (const f of docsFiles) {
    let content;
    try {
      content = render(`docs/${f}`, { project_name: name });
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
      content = `# ${path.basename(f, path.extname(f))}\n\n${placeholder}: 待编写>>\n`;
    }
    contents.push([path.join(root, docsDir, f), content]);
  }
  contents.push([path.join(root, "AGENTS.md"), render("AGENTS.md", { project_name: name })]);
  const actions = contents.map(([file, content]) => new Action(file, content, exists(file) ? "keep" : "create"));
  return actions;
}

export function apply(actions, root, dryRun) {
  const written = actions.filter((a) => a.status === "create");
  if (!dryRun) {
    for (const a of written) write(a.path, a.content);
  }
  return written;
}

export function applyActions(actions, dryRun) {
  if (dryRun) return;
  for (const a of actions) {
    if (["create", "regenerate"].includes(a.status)) {
      const before = existing(a.path);
      write(a.path, a.content);
      a.changed = before !== null && before.replace(/\r\n/g, "\n") !== a.content.replace(/\r\n/g, "\n");
    }
  }
}

export function describe(actions, root, dryRun) {
  const verb = dryRun ? "将" : "已";
  return actions.map((a) => {
    const where = relPosix(root, a.path);
    if (a.status === "create") return `${verb}创建  ${where}`;
    if (a.status === "regenerate") {
      const note = dryRun ? "" : a.changed ? "（原内容与规则源不一致，已被覆盖）" : "，内容无变化";
      return `${verb}重新生成  ${where}${note}`;
    }
    if (a.status === "conflict") return `保留不动  ${where}  —— ${a.note}`;
    return `已存在，保留  ${where}`;
  }).join("\n");
}

export function planSkill(root, std, name, description, title) {
  const scfg = std.skills;
  const pattern = scfg.name_pattern ?? "^[a-z0-9]+(-[a-z0-9]+)*$";
  if (!new RegExp(`^(?:${pattern})$`).test(name)) {
    throw new ToolError(`skill 名 \`${name}\` 不合规：要匹配 ${pattern}（小写字母、数字、连字符）`);
  }
  const limit = Number(scfg.name_max_chars ?? 64);
  if (Array.from(name).length > limit) throw new ToolError(`skill 名 \`${name}\` 超过 ${limit} 个字符`);
  const target = path.join(root, scfg.default_root ?? ".agents/skills", name, "SKILL.md");
  const content = render("skill/SKILL.md", { skill_name: name, skill_title: title || name,
    skill_description: description || DEFAULT_SKILL_DESCRIPTION });
  return new Action(target, content, exists(target) ? "keep" : "create");
}
