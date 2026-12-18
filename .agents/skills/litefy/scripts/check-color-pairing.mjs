#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  collectCssFiles,
  findProjectRoot,
  parseRootArg,
  readLitefyConfig,
  resolveSourceRoot,
  toPosixRel,
  walkFiles,
} from "./lib/project.mjs";

const PARTNER = new Map([
  ["background", ["foreground"]],
  ["card", ["card-fg", "foreground"]],
  ["popover", ["popover-fg", "foreground"]],
  ["primary", ["primary-fg"]],
  ["primary-hover", ["primary-fg"]],
  ["muted", ["muted-fg"]],
  ["accent", ["accent-fg"]],
  ["disabled", ["disabled-fg"]],
  ["destructive", ["destructive-fg"]],
  ["destructive-hover", ["destructive-fg"]],
  ["info", ["info-fg"]],
  ["info-hover", ["info-fg"]],
  ["success", ["success-fg"]],
  ["success-hover", ["success-fg"]],
  ["warning", ["warning-fg"]],
  ["warning-hover", ["warning-fg"]],
]);

const TEXT_COLOR = new Set([
  ...new Set([...PARTNER.values()].flat()),
  "foreground",
  "inherit",
  "current",
  "transparent",
  "destructive-independent",
  "info-independent",
  "success-independent",
  "warning-independent",
]);

const SCAN_EXT = new Set([".ts", ".tsx"]);
const PSEUDO = /\b(?:before|after):/u;
const IGNORE = "color-pairing-ignore";

const MESSAGES = {
  en: {
    stateMissing: (rel, line, bg, state, expect, texts) =>
      `${rel}:${line} missing state pair: bg-${bg} [${state}] needs text-${expect.join(" / ")}, found ${texts}`,
    clash: (rel, line, bg, text, state) =>
      `${rel}:${line} role clash: bg-${bg} with text-${text} [${state}]`,
    wrongPair: (rel, line, bg, expect, text, state) =>
      `${rel}:${line} wrong pair: bg-${bg} expects text-${expect.join(" / ")}, got text-${text} [${state}]`,
    hiddenUtility: (rel, line, name, prop) =>
      `${rel}:${line} @utility ${name} hides colors: ${prop}: var(--color-*); write the color pair in the skin class string`,
  },
  zh: {
    stateMissing: (rel, line, bg, state, expect, texts) =>
      `${rel}:${line} 状态漏配：bg-${bg} [${state}] 的文字色须为 text-${expect.join(" / ")}，实为 ${texts}`,
    clash: (rel, line, bg, text, state) =>
      `${rel}:${line} 撞色：bg-${bg} 配 text-${text} [${state}]`,
    wrongPair: (rel, line, bg, expect, text, state) =>
      `${rel}:${line} 错配：bg-${bg} 应配 text-${expect.join(" / ")}，实为 text-${text} [${state}]`,
    hiddenUtility: (rel, line, name, prop) =>
      `${rel}:${line} @utility ${name} 藏配色：${prop}: var(--color-*)，配色须写在皮肤 class 串`,
  },
};

function chunks(text) {
  const parts = [];
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/gu;
  let m;
  while ((m = re.exec(text))) {
    parts.push({ raw: m[1] ?? m[2] ?? m[3], idx: m.index, end: m.index + m[0].length });
  }
  const merged = [];
  let cur = null;
  for (const part of parts) {
    if (cur) {
      if (/^\s*\+\s*$/u.test(text.slice(cur.end, part.idx))) {
        cur.raw += " " + part.raw;
        cur.end = part.end;
        continue;
      }
      merged.push(cur);
    }
    cur = { ...part };
  }
  if (cur) merged.push(cur);
  const out = [];
  for (const chunk of merged) {
    for (const part of chunk.raw.split(/\$\{[^}]*\}/u)) {
      if (part.trim()) out.push({ text: part, idx: chunk.idx });
    }
  }
  return out;
}

function parseToken(token) {
  const at = token.lastIndexOf(":");
  const state = at < 0 ? "" : token.slice(0, at + 1);
  const bare = at < 0 ? token : token.slice(at + 1);
  const bg = /^bg-([a-z][a-z-]*)$/u.exec(bare);
  if (bg && PARTNER.has(bg[1])) return { state, kind: "bg", role: bg[1] };
  const text = /^text-([a-z][a-z-]*)$/u.exec(bare);
  if (text && TEXT_COLOR.has(text[1])) return { state, kind: "text", role: text[1] };
  return null;
}

export function checkColorPairing({ projectRoot, scanDirs, cssFiles, locale = "en" }) {
  const messages = MESSAGES[locale] ?? MESSAGES.en;
  const problems = [];
  const exemptions = [];
  const files = scanDirs.flatMap((dir) => walkFiles(dir, SCAN_EXT));

  for (const file of files) {
    const raw = readFileSync(file, "utf8");
    const rel = toPosixRel(projectRoot, file);
    for (const { text: chunk, idx } of chunks(raw)) {
      const tokens = chunk.trim().split(/\s+/u).filter(Boolean);
      if (tokens.length < 2) continue;
      const parsed = tokens.map((token) => parseToken(token)).filter(Boolean);
      const bgs = parsed.filter((p) => p.kind === "bg");
      if (!bgs.length) continue;
      const texts = parsed.filter((p) => p.kind === "text");
      const line = raw.slice(0, idx).split("\n").length;
      const sourceLine = raw.split("\n")[line - 1] ?? "";
      for (const bg of bgs) {
        const same = texts.filter((t) => t.state === bg.state);
        if (bg.state && !PSEUDO.test(bg.state) && texts.length) {
          const expect = PARTNER.get(bg.role);
          const paired = texts.some((t) => t.role.endsWith("-independent") || expect.includes(t.role));
          if (!paired) {
            if (sourceLine.includes(IGNORE)) {
              exemptions.push(`${rel}:${line} bg-${bg.role} [${bg.state}]`);
            } else {
              problems.push(
                messages.stateMissing(
                  rel,
                  line,
                  bg.role,
                  bg.state,
                  expect,
                  texts.map((t) => `text-${t.role}`).join(" / "),
                ),
              );
            }
          }
        }
        for (const text of same) {
          if (text.role === bg.role) {
            problems.push(messages.clash(rel, line, bg.role, text.role, bg.state || "base"));
            continue;
          }
          const expect = PARTNER.get(bg.role);
          if (text.role.endsWith("-independent")) continue;
          if (!expect.includes(text.role)) {
            problems.push(messages.wrongPair(rel, line, bg.role, expect, text.role, bg.state || "base"));
          }
        }
      }
    }
  }

  for (const file of cssFiles) {
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const rel = toPosixRel(projectRoot, file);
    const re = /@utility\s+([a-z0-9-]+)\s*\{([\s\S]*?)\n\}/gu;
    let m;
    while ((m = re.exec(raw))) {
      const [, name, body] = m;
      if (name.startsWith("bg-")) continue;
      const line = raw.slice(0, m.index).split("\n").length;
      for (const prop of ["background-color", "color"]) {
        const found = new RegExp(`(?<![\\w-])${prop}\\s*:\\s*var\\(--color-`, "u").exec(body);
        if (found) problems.push(messages.hiddenUtility(rel, line, name, prop));
      }
    }
  }

  return { problems, exemptions };
}

function runCli() {
  const rootArg = parseRootArg(process.argv.slice(2));
  const start = rootArg ? resolve(rootArg) : process.cwd();
  const projectRoot = findProjectRoot(start);
  const config = readLitefyConfig(projectRoot);
  const sourceRoot = resolveSourceRoot(projectRoot, config);
  const cssFiles = collectCssFiles(projectRoot, sourceRoot, config);
  const { problems, exemptions } = checkColorPairing({
    projectRoot,
    scanDirs: [sourceRoot],
    cssFiles,
  });
  if (problems.length) {
    console.error(`✗ color pairing check: ${problems.length} problem(s)`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }
  const suffix = exemptions.length ? ` (${exemptions.length} non-text exemption(s))` : "";
  console.log(
    `✓ color pairing check: no role clash in the same state, backgrounds pair with foregrounds, state backgrounds carry paired foregrounds, utilities hide no colors${suffix}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli();
}