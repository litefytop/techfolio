#!/usr/bin/env node
/** standardize-agents 的命令行入口。

    node agent_stds.mjs check <项目目录>        审计
    node agent_stds.mjs init  <项目目录>        搭建脚手架
    node agent_stds.mjs rules                  规则清单

零第三方依赖，需要 Node.js 18 及以上。完整用法见 --help。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as checks from "./lib/checks.mjs";
import { Context, loadStandard, MIN_NODE, sorted, ToolError } from "./lib/core.mjs";
import * as init from "./lib/init.mjs";
import { jsonReport, markdownReport, rulesJson, rulesMarkdown, rulesText, textReport } from "./lib/report.mjs";
import { RULE_MAP } from "./lib/rules.mjs";
import { parseToml, TomlError } from "./lib/toml.mjs";

const EXIT_OK = 0;
const EXIT_FAIL = 1;
const EXIT_ERROR = 2;
const SEVERITIES = ["error", "warning", "info", "off"];

const USAGE = `用法：agent_stds.mjs [--standard 清单] <子命令> [参数]

审计并搭建项目的 AI agent 配置

子命令：
  check <项目目录>              审计项目是否符合标准；有错误时退出码为 1
  init <项目目录>               搭建脚手架：只创建缺失的文件，不覆盖已有文件
  new-skill <名字> [项目目录]    新增一个项目 skill（名字：小写字母、数字、连字符）
  rules                         打印规则清单

通用选项：
  --standard <文件>             自定义标准清单（默认用技能目录下的 standard.toml）
  -h, --help                    显示这份帮助

各子命令的选项：
  --format text|json|markdown   输出格式（check、rules）
  --select <前缀,…>             只跑这些规则前缀，逗号分隔（check），例如 AGENTS,SKILL
  --name <显示名>               项目显示名（init，默认取目录名）
  --description <描述>          skill 的 description：做什么、什么时候用（new-skill）
  --title <标题>                SKILL.md 的一级标题（new-skill，默认与 skill 名相同）
  --dry-run                     只列出会做什么，不写入（init、new-skill）

退出码：0 通过 ｜ 1 有错误，或 init 遇到需要先处理的文件 ｜ 2 用法、标准清单或运行环境有问题`;

class UsageError extends Error {}

const COMMANDS = ["check", "init", "new-skill", "rules"];
const OPTIONS = {
  check: { "--format": "format", "--select": "select" },
  init: { "--name": "name", "--dry-run": "dryRun" },
  "new-skill": { "--description": "description", "--title": "title", "--dry-run": "dryRun" },
  rules: { "--format": "format" },
};
const GLOBAL_OPTIONS = { "--standard": "standard" };
const FLAGS = new Set(["dryRun"]);

/** 解析命令行。支持 `--format json`、`--format=json`、`--dry-run` 这些常见写法；--standard 放在子命令前后都行。 */
function parseArgs(argv) {
  const opts = { standard: null, format: null, select: null, name: null, description: null,
    title: null, dryRun: false, command: null, positional: [] };
  const take = (allowed, i) => {
    const [key, inline] = argv[i].split("=", 2);
    const name = allowed[key];
    if (!name) throw new UsageError(`子命令 ${opts.command} 不认识选项 ${key}`);
    if (FLAGS.has(name)) {
      if (inline !== undefined) throw new UsageError(`选项 ${key} 不带值`);
      opts[name] = true;
      return i + 1;
    }
    const value = inline !== undefined ? inline : argv[i + 1];
    if (value === undefined) throw new UsageError(`选项 ${key} 后面缺少值`);
    opts[name] = value;
    return inline !== undefined ? i + 1 : i + 2;
  };
  let i = 0;
  for (; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") {
      opts.help = true;
    } else if (a === "--standard" || a.startsWith("--standard=")) {
      i = take(GLOBAL_OPTIONS, i) - 1;
    } else if (a.startsWith("-") && a !== "-") {
      throw new UsageError(`子命令之前不认识选项 ${a}`);
    } else {
      opts.command = a;
      break;
    }
  }
  if (opts.command === null) {
    if (opts.help) return opts;
    throw new UsageError("缺少子命令");
  }
  if (!COMMANDS.includes(opts.command)) throw new UsageError(`不认识的子命令：${opts.command}（可选：${COMMANDS.join(", ")}）`);
  const allowed = { ...OPTIONS[opts.command], ...GLOBAL_OPTIONS };
  for (i += 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") opts.help = true;
    else if (a.startsWith("-") && a !== "-") i = take(allowed, i) - 1;
    else opts.positional.push(a);
  }
  const arity = { check: [0, 1], init: [0, 1], "new-skill": [1, 2], rules: [0, 0] }[opts.command];
  if (opts.positional.length < arity[0] || opts.positional.length > arity[1]) {
    const expected = { check: "<项目目录>", init: "<项目目录>", "new-skill": "<名字> [项目目录]", rules: "" }[opts.command];
    throw new UsageError(`子命令 ${opts.command} 的参数应为：${expected || "（无）"}`);
  }
  if (opts.format !== null && !["text", "json", "markdown"].includes(opts.format)) {
    throw new UsageError(`--format 只能是 text、json 或 markdown，收到的是 ${opts.format}`);
  }
  return opts;
}

/** 读一个 TOML 文件：读不了、解不了都按「无法继续」处理。 */
function readToml(file, problem) {
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(file));
  } catch (e) {
    if (e instanceof TypeError) throw new ToolError(`${file} ${problem}：不是 UTF-8 编码`);
    throw new ToolError(`${file} ${problem}：无法读取（${e.code ?? e.message}）`);
  }
  try {
    return parseToml(text);
  } catch (e) {
    if (e instanceof TomlError) throw new ToolError(`${file} ${problem}：${e.message}`);
    throw e;
  }
}

/** 读取标准清单和项目根目录。项目根目录如果有 standardize-agents.toml，用它的 [levels] 覆盖全局级别。
 *
 * create=true 时项目目录不存在就创建（预演除外）。
 */
function openProject(args, create = false) {
  const std = loadStandard(args.standard);
  // new-skill 的第一个位置参数是 skill 名，项目目录是第二个；其它子命令项目目录是第一个。缺省为当前目录。
  const project = args.positional[args.command === "new-skill" ? 1 : 0] ?? ".";
  let root;
  try {
    root = fs.realpathSync.native(project);   // 解析链接、还原真实大小写，和 Path.resolve() 一致
  } catch {
    root = path.resolve(project);
  }
  const st = fs.statSync(root, { throwIfNoEntry: false });
  if (st === undefined) {
    if (!create) throw new ToolError(`项目目录不存在：${root}`);
    if (!args.dryRun) fs.mkdirSync(root, { recursive: true });
  } else if (!st.isDirectory()) {
    throw new ToolError(`项目路径存在，但不是目录：${root}`);
  }
  const override = path.join(root, "standardize-agents.toml");
  if (fs.statSync(override, { throwIfNoEntry: false })?.isFile()) {
    const extra = readToml(override, "不是合法的 TOML");
    if (Object.keys(extra).some((k) => k !== "levels")) {
      throw new ToolError(`${override} 只支持 [levels] 一节；其它设置请改技能目录下的 standard.toml。`);
    }
    const levels = extra.levels ?? {};
    if (typeof levels !== "object" || Array.isArray(levels)) throw new ToolError(`${override} 的 [levels] 必须是一节`);
    const unknown = Object.keys(levels).filter((k) => !Object.hasOwn(RULE_MAP, k));
    if (unknown.length) throw new ToolError(`${override} 的 [levels] 里有不存在的规则：${sorted(unknown).join(", ")}`);
    for (const [k, v] of Object.entries(levels)) {
      if (!SEVERITIES.includes(v)) throw new ToolError(`${override} 的 [levels] 里 ${k} 的级别不认识：${v}（可选：${SEVERITIES.join("、")}）`);
    }
    std.levels = { ...(std.levels ?? {}), ...levels };
  }
  return [root, std];
}

const out = (s = "") => process.stdout.write(`${s}\n`);

function cmdCheck(args) {
  const [root, std] = openProject(args);
  const select = args.select ? args.select.split(",").map((s) => s.trim()).filter(Boolean) : [];
  const ctx = checks.runChecks(new Context(root, std, select));
  const version = std.version ?? "?";
  if (args.format === "json") out(JSON.stringify(jsonReport(ctx, version), null, 2));
  else if (args.format === "markdown") out(markdownReport(ctx, version).trimEnd());
  else out(textReport(ctx, version));
  return ctx.count("error") ? EXIT_FAIL : EXIT_OK;
}

function cmdInit(args) {
  const [root, std] = openProject(args, true);
  const name = args.name ?? path.basename(root);
  const actions = init.plan(root, std, name);
  init.apply(actions, root, args.dryRun);
  const lines = init.describe(actions, root, args.dryRun);
  out(`项目：${root}`);
  out();
  out(lines);
  if (args.dryRun) {
    out();
    out("这是预演，没有写入任何文件；去掉 --dry-run 执行。");
  } else {
    out();
    out("下一步：");
    out("  1. 把带 <<待填写 的地方换成项目的真实内容 —— 先读一遍仓库再填，不要猜。");
    out(`  2. 运行检查：node agent_stds.mjs check "${root}"`);
  }
  return EXIT_OK;
}

function cmdNewSkill(args) {
  const [root, std] = openProject(args, true);
  const action = init.planSkill(root, std, args.positional[0], args.description, args.title);
  init.applyActions([action], args.dryRun);
  out(init.describe([action], root, args.dryRun));
  if (action.status === "create" && !args.description && !args.dryRun) {
    out("没有提供 --description：SKILL.md 里的 description 还是占位符，记得填写。");
  }
  return EXIT_OK;
}

function cmdRules(args) {
  if (args.format === "json") out(JSON.stringify(rulesJson(), null, 2));
  else if (args.format === "markdown") out(rulesMarkdown());
  else out(rulesText());
  return EXIT_OK;
}

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    process.stderr.write(`${USAGE}\n\nagent_stds.mjs：错误：${e.message}\n`);
    return EXIT_ERROR;
  }
  if (args.help) {
    out(USAGE);
    return EXIT_OK;
  }
  try {
    return { check: cmdCheck, init: cmdInit, "new-skill": cmdNewSkill, rules: cmdRules }[args.command](args);
  } catch (e) {
    if (e instanceof ToolError) {
      process.stderr.write(`错误：${e.message}\n`);
      return EXIT_ERROR;
    }
    throw e;
  }
}

// 作为脚本直接运行时执行（被 import 时不执行）。
if (process.argv[1] && isMain(process.argv[1])) {
  const [major] = process.versions.node.split(".").map(Number);
  if (major < MIN_NODE) {
    process.stderr.write(`需要 Node.js ${MIN_NODE} 及以上，当前是 ${process.versions.node}。\n`);
    process.exitCode = EXIT_ERROR;
  } else {
    try {
      process.exitCode = main();
    } catch (e) {
      process.stderr.write(`内部错误（这是本工具的缺陷，请把下面的信息反馈给维护者）：\n${e?.stack ?? e}\n`);
      process.exitCode = EXIT_ERROR;
    }
  }
}

/** argv[1] 是不是本文件。两边都按真实路径比较：技能目录经常是通过链接安装的（比如 ~/.agents/skills 下的目录联接）。 */
function isMain(entry) {
  const real = (p) => {
    try {
      return fs.realpathSync.native(p);
    } catch {
      return path.resolve(p);
    }
  };
  return real(entry) === real(fileURLToPath(import.meta.url));
}
