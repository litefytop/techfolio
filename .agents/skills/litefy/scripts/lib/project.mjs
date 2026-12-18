import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".output",
  ".react-router",
  ".turbo",
  "coverage",
  ".agents",
]);

export function findProjectRoot(start = process.cwd()) {
  let current = resolve(start);
  while (true) {
    if (existsSync(join(current, "litefy.json"))) return current;
    const parent = dirname(current);
    if (parent === current) return resolve(start);
    current = parent;
  }
}

export function readLitefyConfig(projectRoot) {
  const configPath = join(projectRoot, "litefy.json");
  if (!existsSync(configPath)) return null;
  try {
    return JSON.parse(readFileSync(configPath, "utf8"));
  } catch {
    return null;
  }
}

export function resolveSourceRoot(projectRoot, config) {
  const componentsPath = config?.components?.path;
  if (componentsPath) {
    const uiRoot = dirname(resolve(projectRoot, componentsPath));
    return dirname(dirname(uiRoot));
  }
  const srcDir = join(projectRoot, "src");
  return existsSync(srcDir) ? srcDir : projectRoot;
}

export function walkFiles(dir, extensions) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      if (SKIP_DIRS.has(name)) continue;
      out.push(...walkFiles(full, extensions));
    } else if (extensions.has(extname(name))) {
      out.push(full);
    }
  }
  return out;
}

export function toPosixRel(projectRoot, file) {
  return relative(projectRoot, file).replaceAll("\\", "/");
}

export function collectCssFiles(projectRoot, scanRoot, config) {
  const files = new Set(walkFiles(scanRoot, new Set([".css"])));
  const stylesPath = config?.styles?.path;
  if (stylesPath) {
    const entry = resolve(projectRoot, stylesPath, "index.css");
    if (existsSync(entry)) files.add(entry);
  }
  return [...files];
}

export function parseRootArg(args) {
  const index = args.indexOf("--root");
  return index >= 0 ? args[index + 1] : undefined;
}