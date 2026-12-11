import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const TOOL = path.join(ROOT, "bin", "biome-baseline.js");
const BIOME = path.join(
  ROOT,
  "node_modules",
  "@biomejs",
  "biome",
  "bin",
  "biome",
);

export function writeFiles(dir, files) {
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
}

// A package folder holding `files`, with this repo's Biome installed as its own. Removed after the
// test.
export function tempPackage(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spillover-lint-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, "node_modules", ".bin"), { recursive: true });
  fs.symlinkSync(BIOME, path.join(dir, "node_modules", ".bin", "biome"));
  writeFiles(dir, files);
  return dir;
}

export function run(dir, command, ...args) {
  return spawnSync(command, args, {
    cwd: dir,
    encoding: "utf8",
    maxBuffer: 1 << 30,
  });
}

export const biome = (dir, ...args) =>
  run(dir, path.join(dir, "node_modules", ".bin", "biome"), ...args);

// Every diagnostic `biome lint` reports, as file, line and rule; a plugin's rule is its file name.
// A plugin that fails to load prints no report, and that fails the test.
export function findings(dir, plugin) {
  const proc = biome(dir, "lint", "--reporter=json", ".");
  if (!proc.stdout.trim()) throw new Error(proc.stderr);
  return JSON.parse(proc.stdout).diagnostics.map((diag) => ({
    path: diag.location.path,
    line: diag.location.start.line,
    rule: diag.category === "plugin" ? plugin : diag.category,
  }));
}

// A config that runs only the given plugins, on every file.
export const pluginsOnly = (plugins) =>
  JSON.stringify({
    linter: { enabled: true, rules: { preset: "none" } },
    formatter: { enabled: false },
    assist: { enabled: false },
    plugins,
  });
