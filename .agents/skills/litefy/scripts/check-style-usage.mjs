#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  findProjectRoot,
  parseRootArg,
  readLitefyConfig,
  resolveSourceRoot,
  toPosixRel,
  walkFiles,
} from "./lib/project.mjs";

const SCAN_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]);
const WIRING_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"]);
const IGNORE = "color-pairing-ignore";

const MESSAGES = {
  en: {
    skeleton: (rel, line, spec) =>
      `${rel}:${line} imports the unstyled skeleton via "${spec}" — import components from "@/ui/litefy/skins" (hooks and utils from "@/ui/litefy/utils")`,
    wiring: (rel) =>
      `${rel}: the scheme stylesheet is not imported anywhere — add @import "@/ui/litefy/styles/index.css"; after @import "tailwindcss"; in the Tailwind entry`,
  },
  zh: {
    skeleton: (rel, line, spec) =>
      `${rel}:${line} 直接引入无样式骨架 "${spec}" —— 组件从 "@/ui/litefy/skins" 导入（hooks 与 utils 从 "@/ui/litefy/utils" 导入）`,
    wiring: (rel) =>
      `${rel}: 没有引入方案样式表 —— 在 Tailwind 入口的 @import "tailwindcss"; 之后补 @import "@/ui/litefy/styles/index.css";`,
  },
};

function isInside(parent, file) {
  const rel = relative(parent, file);
  return rel !== "" && !rel.startsWith("..") && !rel.startsWith("/");
}

function collectImports(source) {
  const seen = new Set();
  const out = [];
  const patterns = [
    /\bfrom\s*["']([^"']+)["']/gu,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/gu,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/gu,
    /\bimport\s+["']([^"']+)["']/gu,
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(source))) {
      const key = `${match.index}:${match[1]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ spec: match[1], index: match.index });
    }
  }
  return out;
}

function isSkeletonImport(spec) {
  const normalized = spec.replaceAll("\\", "/");
  if (normalized === "litefy") return false;
  return (
    /\/litefy\/components(?:\/|$)/u.test(normalized) ||
    /\/litefy(?:\/index)?$/u.test(normalized)
  );
}

export function checkStyleUsage({ projectRoot, sourceRoot, config, locale = "en" }) {
  const messages = MESSAGES[locale] ?? MESSAGES.en;
  const problems = [];
  const componentsPath = config?.components?.path
    ? resolve(projectRoot, config.components.path)
    : resolve(sourceRoot, "ui", "litefy", "components");
  const uiRoot = dirname(componentsPath);
  const files = walkFiles(sourceRoot, WIRING_EXT).filter((file) => !isInside(uiRoot, file));

  for (const file of files) {
    if (!SCAN_EXT.has(extname(file))) continue;
    const raw = readFileSync(file, "utf8");
    const rel = toPosixRel(projectRoot, file);
    for (const { spec, index } of collectImports(raw)) {
      if (!isSkeletonImport(spec)) continue;
      const line = raw.slice(0, index).split("\n").length;
      const sourceLine = raw.split("\n")[line - 1] ?? "";
      if (sourceLine.includes(IGNORE)) continue;
      problems.push(messages.skeleton(rel, line, spec));
    }
  }

  if (config?.scheme) {
    const wired = files.some((file) => {
      const raw = readFileSync(file, "utf8").replaceAll("\\", "/");
      return /\/litefy\/styles\/index\.css/u.test(raw);
    });
    if (!wired) {
      problems.push(messages.wiring(toPosixRel(projectRoot, sourceRoot) || sourceRoot));
    }
  }

  return { problems };
}

function runCli() {
  const rootArg = parseRootArg(process.argv.slice(2));
  const start = rootArg ? resolve(rootArg) : process.cwd();
  const projectRoot = findProjectRoot(start);
  const config = readLitefyConfig(projectRoot);
  const sourceRoot = resolveSourceRoot(projectRoot, config);
  const { problems } = checkStyleUsage({ projectRoot, sourceRoot, config });
  if (problems.length) {
    console.error(`✗ style usage check: ${problems.length} problem(s)`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }
  const styleNote = config?.scheme ? " and the scheme stylesheet is wired into the Tailwind entry" : "";
  console.log(
    `✓ style usage check: app code imports skinned components from the skins lane only${styleNote}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli();
}