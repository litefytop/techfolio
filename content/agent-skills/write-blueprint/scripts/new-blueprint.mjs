#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let root = process.cwd();
const positional = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--root") root = path.resolve(args[++i]);
  else positional.push(args[i]);
}

const fail = (msg) => {
  console.error("错误：" + msg);
  process.exit(2);
};

const src = positional[0];
if (!src) fail("用法：node new-blueprint.mjs <目标代码文件路径> [--root <项目根>]");

const moduleName = path.basename(src, path.extname(src));
if (!moduleName) fail("无法从路径解析模块名");

const relDir = path.dirname(path.relative(root, path.resolve(root, src)));
const dir = relDir === "." ? path.join(root, ".agents", "docs", "blueprints") : path.join(root, ".agents", "docs", "blueprints", relDir);
const target = path.join(dir, `${moduleName}.md`);
const rel = path.relative(root, target).split(path.sep).join("/");

if (fs.existsSync(target)) {
  console.error(`蓝图已存在，不覆盖：${rel}`);
  process.exit(1);
}

const skeleton = [
  `# ${moduleName}`,
  "",
  "<<待填写: 这个模块要做什么，一句话。边界：不做什么。是既有模块的延伸、组合还是全新领域——组合关系判定见 write-blueprint 技能步骤 2。>>",
  "",
  "## 组合",
  "",
  "<!-- 没有组合的模块删除本节。组合格式与可解析约定见 write-blueprint 技能步骤 3 的字面示例。 -->",
  "",
  "## 步骤",
  "",
  "<<待填写: 分几步，每步一个动作；每步给可核验的完成标志。蓝图写目标态，写完不随实现漂移；实现归源码，现状归 .agents/docs/。>>",
  "",
].join("\n");

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(target, skeleton, { encoding: "utf8" });

console.log(`已创建 ${rel}`);
const indexRel = path.relative(path.join(root, ".agents", "docs"), target).split(path.sep).join("/");
console.log("登记 .agents/docs/README.md 索引：");
console.log(`| [${moduleName}](${indexRel}) | <<待填写: 一句话>> |`);
