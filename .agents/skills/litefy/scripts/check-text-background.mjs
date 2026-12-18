#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  findProjectRoot,
  parseRootArg,
  readLitefyConfig,
  resolveSourceRoot,
  toPosixRel,
  walkFiles,
} from "./lib/project.mjs";

const ROLES = [
  "primary",
  "muted",
  "accent",
  "card",
  "popover",
  "destructive",
  "info",
  "success",
  "warning",
];
const NEEDLE = new RegExp(`text-(${ROLES.join("|")})-fg`, "gu");
const BARE_NEEDLE = /text-(primary|destructive|info|success|warning)(?![-\w])/u;
const LOOKBACK = 30;
const IGNORE = "color-pairing-ignore";

const MESSAGES = {
  en: {
    bare: (rel, line, trim) =>
      `${rel}:${line}: role colors cannot be bare text (role backgrounds are tuned for light surfaces with their paired foreground); use text-<role>-independent as standalone text or foreground on the canvas — ${trim}`,
    missing: (rel, line, missing, trim) =>
      `${rel}:${line}: ${missing} has no matching same-role background nearby — ${trim}`,
  },
  zh: {
    bare: (rel, line, trim) =>
      `${rel}:${line}: role 色不能裸当文字（背景色档按浅底配对设计），改走同色 -independent 独立前景档 —— ${trim}`,
    missing: (rel, line, missing, trim) =>
      `${rel}:${line}: ${missing} 没有对应背景色 —— ${trim}`,
  },
};

export function checkTextBackground({
  projectRoot,
  scanDirs,
  locale = "en",
  inheritedSurfaceFiles = [],
}) {
  const messages = MESSAGES[locale] ?? MESSAGES.en;
  const skipFiles = new Set(inheritedSurfaceFiles.map((file) => file.replaceAll("\\", "/")));
  const violations = [];
  const files = scanDirs.flatMap((dir) => walkFiles(dir, new Set([".ts", ".tsx"])));

  for (const file of files) {
    const rel = toPosixRel(projectRoot, file);
    if (skipFiles.has(rel)) continue;
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      if (line.includes(IGNORE)) return;
      if (BARE_NEEDLE.test(line)) {
        violations.push(messages.bare(rel, index + 1, line.trim().slice(0, 100)));
        return;
      }
      const hits = [...line.matchAll(NEEDLE)].map((m) => m[1]);
      if (hits.length === 0) return;
      const window = lines.slice(Math.max(0, index - LOOKBACK), index + 1).join("\n");
      const missing = [...new Set(hits)].filter(
        (role) => !new RegExp(`bg-${role}(?:-hover)?(?![\\w-])`, "u").test(window),
      );
      if (missing.length === 0) return;
      violations.push(
        messages.missing(
          rel,
          index + 1,
          missing.map((role) => `text-${role}-fg`).join(" / "),
          line.trim().slice(0, 100),
        ),
      );
    });
  }

  return { violations };
}

function runCli() {
  const rootArg = parseRootArg(process.argv.slice(2));
  const start = rootArg ? resolve(rootArg) : process.cwd();
  const projectRoot = findProjectRoot(start);
  const config = readLitefyConfig(projectRoot);
  const sourceRoot = resolveSourceRoot(projectRoot, config);
  const { violations } = checkTextBackground({ projectRoot, scanDirs: [sourceRoot] });
  if (violations.length > 0) {
    console.error(`✗ text background check: ${violations.length} problem(s)`);
    for (const violation of violations) console.error(`  ${violation}`);
    process.exitCode = 1;
    return;
  }
  console.log("✓ text background check: every paired foreground sits on its same-role background");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli();
}