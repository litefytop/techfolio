#!/usr/bin/env node
/** new-blueprint：为目标代码文件生成同名蓝图骨架。blueprint-writing 技能步骤 3 用。

    node new-blueprint.mjs <目标代码文件路径> [--root <项目根>]

    蓝图位置固定：<项目根>/.agents/docs/blueprints/<源文件相对目录>/<模块名>.md，所有项目统一，
    蓝图路径镜像源文件路径，只换根目录与后缀（app/ui/x/button.tsx → .agents/docs/blueprints/app/ui/x/button.md）。
    - 模块名 = 路径文件名去掉扩展名（蓝图与代码文件同名，只换目录和后缀）。
    - 目录 = 源文件的相对目录；项目根文件直接落 .agents/docs/blueprints/ 根。机械规则，与校验侧 check-blueprint.mjs 同源，不另起域名。
    - 只解析路径字符串：目标代码文件还不存在也可以——蓝图先行，蓝图先于代码出生。
    - 蓝图已存在时不覆盖（退出码 1）：只创建缺失的文件。
    - 骨架带占位符，内容填充归 AI（按 SKILL.md 步骤 3），脚本不做任何判断。

    零第三方依赖，需要 Node.js 18+。
 */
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
  "<<待填写: 这个模块要做什么，一句话。边界：不做什么。是既有模块的延伸、组合还是全新领域——组合关系判定见 blueprint-writing 技能步骤 2。>>",
  "",
  "## 组合",
  "",
  "<!-- 没有组合的模块删除本节。组合格式与可解析约定见 blueprint-writing 技能步骤 3 的字面示例。 -->",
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
