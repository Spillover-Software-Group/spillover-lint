#!/usr/bin/env node
// Regenerate the baseline at the end of the `overrides` array in a package's biome.jsonc, wherever
// that array sits: the files that already broke a rule when it was turned on.
//
// Usage: biome-baseline <package-dir> [--check]
//
// Strips the generated block, runs Biome, and writes the block back with one entry per rule listing
// the files that break it today. `--check` writes nothing: it compares the committed block with the
// same run and exits non-zero on any difference, naming the files per rule, both ways (a file that
// breaks a rule and is not listed; a listed file that no longer breaks it).
//
// A built-in rule's entry switches the rule off for its files. A plugin (a `.grit` rule) cannot be
// switched off that way: Biome reports its findings as `plugin`, with no rule name, and plugins
// declared in several overrides add up, so only a negated path in the one override that declares
// the plugin excuses a file. So each plugin runs alone to learn its files, and a plugin with any
// gets one entry, `{ "includes": [<its scope>, "!<file>", ...], "plugins": [<path>] }`, which then
// is the plugin's only declaration: the tool takes the plugin out of the hand-written override that
// declared it. From then on the generated entry is where the plugin lives, even once no file breaks
// it. A plugin is baselined only when it is declared as a plain path, once, in an override whose
// `includes` has no negated path (or at the top level).
//
// Only findings that fail `biome check --error-on-warnings` are baselined. A plugin that cannot load,
// or that errors while it runs, stops the tool: it never reads as a plugin with no files.
//
// Every rule stays on at its configured severity, so new code is gated. An entry is a debt marker:
// when you touch a listed file, fix the finding and delete its line.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: biome-baseline <package-dir> [--check]";
// Found at any indent: Biome indents with tabs unless a config says otherwise.
const MARKER =
  "// Everything below is the baseline for a rule turned on after the code was written";
const PROBE = ".biome-baseline-probe.json";
// What fails `biome check --error-on-warnings`. An `info` passes it, so it is never baselined.
const FAILS = new Set(["warning", "error", "fatal"]);

class Failure extends Error {}

// The offset of the next character that is not whitespace or a comment.
function skipBlank(text, from) {
  let i = from;
  for (;;) {
    if (/\s/.test(text[i] ?? "")) i++;
    else if (text.startsWith("//", i))
      i = text.includes("\n", i) ? text.indexOf("\n", i) : text.length;
    else if (text.startsWith("/*", i)) i = text.indexOf("*/", i) + 2;
    else return i;
  }
}

// The end of the string literal that starts at `start`, past its closing quote.
function stringEnd(text, start) {
  let end = start + 1;
  while (text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
  return end + 1;
}

// JSONC: the JSON text with comments and trailing commas removed, and every string literal with its
// offsets in the original text.
function scanJsonc(text) {
  const strings = [];
  let json = "";
  let i = 0;
  while (i < text.length) {
    if (text[i] === '"') {
      const end = stringEnd(text, i);
      strings.push({ start: i, end, value: JSON.parse(text.slice(i, end)) });
      json += text.slice(i, end);
      i = end;
    } else if (text.startsWith("//", i) || text.startsWith("/*", i)) {
      i = skipBlank(text, i);
    } else {
      if (text[i] !== "," || !"]}".includes(text[skipBlank(text, i + 1)]))
        json += text[i];
      i++;
    }
  }
  return { json, strings };
}

const parseJsonc = (text) => JSON.parse(scanJsonc(text).json);

// A file path as a Biome glob that matches only that file, and back.
const toGlob = (file) => file.replace(/[\\*?[\]{}]/g, "\\$&");
const fromGlob = (glob) => glob.replace(/\\(.)/g, "$1");

// The offsets of the top-level `overrides` array's brackets, or null when the config has none.
function overridesSpan(text) {
  let depth = 0;
  let key = null;
  let start = -1;
  for (let i = skipBlank(text, 0); i < text.length; i = skipBlank(text, i)) {
    const c = text[i];
    if (c === '"') {
      const end = stringEnd(text, i);
      if (depth === 1 && text[skipBlank(text, end)] === ":")
        key = JSON.parse(text.slice(i, end));
      i = end;
      continue;
    }
    if (c === "[" && depth === 1 && key === "overrides") start = i;
    if (c === "{" || c === "[") depth++;
    if (c === "}" || c === "]") depth--;
    if (c === "]" && depth === 1 && start !== -1) return { start, end: i };
    i++;
  }
  return null;
}

// The config cut where the generated block goes, at the end of the `overrides` array wherever that
// array sits: `head` ends with the hand-written entries, `block` holds the generated ones, and
// `tail` starts at the array's closing bracket.
function split(text) {
  const span = overridesSpan(text);
  if (!span) {
    const body = text.trimEnd();
    if (!body.endsWith("}"))
      throw new Failure("config must end with the closing brace");
    const head = `${body.slice(0, -1).trimEnd().replace(/,$/, "")},\n  "overrides": [`;
    return { head, block: "", tail: "]\n}\n" };
  }
  const marker = text.indexOf(MARKER);
  if (marker !== -1 && (marker < span.start || marker > span.end))
    throw new Failure(
      "the baseline marker must sit inside the overrides array",
    );
  const cut = marker === -1 ? span.end : marker;
  return {
    head: text.slice(0, cut).trimEnd().replace(/,$/, ""),
    block: marker === -1 ? "" : text.slice(marker, span.end),
    tail: text.slice(span.end),
  };
}

// The config again, with `entries` (rendered text, or none) at the end of the overrides array. An
// empty array that ends the config goes, key and all.
function join({ head, tail }, entries) {
  if (entries)
    return `${head}${head.endsWith("[") ? "\n" : ",\n"}${entries}\n  ${tail}`;
  if (head.endsWith("[") && /^\]\s*\}\s*$/.test(tail))
    return `${head.slice(0, head.lastIndexOf('"overrides"')).trimEnd().replace(/,$/, "")}\n}\n`;
  return `${head}\n  ${tail}`;
}

// What the committed block records: per built-in rule its files, per plugin its scope and files.
function committedBlock(block) {
  const rules = new Map();
  const plugins = new Map();
  for (const entry of parseJsonc(`[${block}]`)) {
    if (entry.plugins) {
      const scope = entry.includes.filter((glob) => !glob.startsWith("!"));
      const files = entry.includes.filter((glob) => glob.startsWith("!"));
      for (const plugin of entry.plugins) {
        plugins.set(plugin, {
          scope,
          files: new Set(files.map((glob) => fromGlob(glob.slice(1)))),
        });
      }
    } else {
      for (const [group, names] of Object.entries(entry.linter.rules)) {
        for (const name of Object.keys(names)) {
          rules.set(`${group}/${name}`, new Set(entry.includes.map(fromGlob)));
        }
      }
    }
  }
  return { rules, plugins };
}

// Plugins the hand-written config declares, each with the `includes` it applies under.
function declaredPlugins(config) {
  const declared = new Map();
  const declare = (plugins, scope) => {
    for (const plugin of plugins ?? []) {
      if (typeof plugin !== "string") continue; // an object form is left alone: never baselined
      if (declared.has(plugin))
        declared.set(plugin, null); // declared twice: never baselined
      else declared.set(plugin, scope);
    }
  };
  declare(config.plugins, ["**"]);
  for (const override of config.overrides ?? [])
    declare(override.plugins, override.includes ?? ["**"]);
  return declared;
}

// Take one plugin's declaration out of the hand-written text.
function undeclare(text, plugin) {
  const { strings } = scanJsonc(text);
  const [token, ...more] = strings.filter((s) => s.value === plugin);
  if (!token || more.length)
    throw new Failure(`${plugin} must appear exactly once to be baselined`);
  const after = skipBlank(text, token.end);
  if (text[after] === ",")
    return text.slice(0, token.start) + text.slice(after + 1);
  const before = text.slice(0, token.start).trimEnd();
  const cut = before.endsWith(",") ? before.length - 1 : token.start;
  return text.slice(0, cut) + text.slice(token.end);
}

function printDrift(committed, probed) {
  let drifted = false;
  for (const key of [
    ...new Set([...committed.keys(), ...probed.keys()]),
  ].sort()) {
    const had = committed.get(key) ?? new Set();
    const has = probed.get(key) ?? new Set();
    const add = [...has].filter((file) => !had.has(file)).sort();
    const remove = [...had].filter((file) => !has.has(file)).sort();
    if (!add.length && !remove.length) continue;
    drifted = true;
    console.log(key);
    for (const file of add)
      console.log(`  add     ${file}  (breaks the rule and is not baselined)`);
    for (const file of remove) {
      console.log(
        `  remove  ${file}  (baselined and no longer breaks the rule)`,
      );
    }
  }
  return drifted;
}

function renderBlock(rules, plugins) {
  const list = (globs) =>
    globs.map((glob) => `        ${JSON.stringify(glob)}`).join(",\n");
  const entries = [...rules.keys()].sort().map((rule) => {
    const [group, name] = rule.split("/");
    const files = [...rules.get(rule)].sort().map(toGlob);
    return (
      `    {\n      "includes": [\n${list(files)}\n      ],\n` +
      `      "linter": { "rules": { "${group}": { "${name}": "off" } } }\n    }`
    );
  });
  for (const plugin of [...plugins.keys()].sort()) {
    const { scope, files } = plugins.get(plugin);
    const globs = [
      ...scope,
      ...[...files].sort().map((file) => `!${toGlob(file)}`),
    ];
    entries.push(
      `    {\n      "includes": [\n${list(globs)}\n      ],\n` +
        `      "plugins": [${JSON.stringify(plugin)}]\n    }`,
    );
  }
  return [
    `  ${MARKER}: the`,
    "  // files that already broke it, one entry per rule. Never add an entry to make new code",
    "  // pass. When you touch a file listed here, fix the finding and delete its line.",
    entries.join(",\n"),
  ].join("\n");
}

function main(args) {
  // The flag is accepted on either side of the package path.
  const flags = args.filter((a) => a.startsWith("-"));
  const paths = args.filter((a) => !a.startsWith("-"));
  if (paths.length !== 1 || flags.some((f) => f !== "--check")) {
    console.error(USAGE);
    return 2;
  }
  const checkOnly = flags.includes("--check");

  const pkg = path.resolve(paths[0]);
  const bin = path.join(pkg, "node_modules", ".bin", "biome");
  const config = ["biome.jsonc", "biome.json"]
    .map((f) => path.join(pkg, f))
    .find(fs.existsSync);
  if (!config || !fs.existsSync(bin)) {
    console.error(`${pkg} is not an installed package with a biome config`);
    console.error(USAGE);
    return 2;
  }
  const original = fs.readFileSync(config, "utf8");
  const { block, ...parts } = split(original);
  const committed = committedBlock(block);
  let hand = join(parts, "");
  const handConfig = parseJsonc(hand);
  const declared = declaredPlugins(handConfig);
  for (const plugin of committed.plugins.keys()) {
    if (declared.has(plugin)) {
      throw new Failure(
        `${plugin} is declared both by hand and in the generated block: keep one`,
      );
    }
  }
  // Every plugin the tool can baseline, with the scope it applies under.
  const scopes = new Map([...declared].filter(([, scope]) => scope));
  for (const [plugin, { scope }] of committed.plugins)
    scopes.set(plugin, scope);

  // Measure against configs with no generated entries, written beside node_modules' own files, so
  // the config on disk stays valid and a failed run leaves nothing behind. Biome reads a plugin's
  // path from the config's folder, so each relative path is rewritten for that folder.
  const probe = path.join(pkg, "node_modules", PROBE);
  const fromProbe = (p) => {
    if (path.isAbsolute(p)) return p;
    const relative = path.relative(path.dirname(probe), path.resolve(pkg, p));
    return relative.startsWith(".") ? relative : `./${relative}`;
  };
  const run = (command, probeConfig) => {
    const relocate = (plugins) =>
      plugins?.map((p) =>
        typeof p === "string"
          ? fromProbe(p)
          : { ...p, path: fromProbe(p.path) },
      );
    const written = {
      ...probeConfig,
      plugins: relocate(probeConfig.plugins),
      overrides: probeConfig.overrides?.map((o) => ({
        ...o,
        plugins: relocate(o.plugins),
      })),
    };
    fs.writeFileSync(probe, JSON.stringify(written, null, 2));
    try {
      const proc = spawnSync(
        bin,
        [
          command,
          "--error-on-warnings",
          `--config-path=node_modules/${PROBE}`,
          "--reporter=json",
          ".",
        ],
        { cwd: pkg, encoding: "utf8", maxBuffer: 1 << 30 },
      );
      if (!proc.stdout?.trim())
        throw new Failure(proc.stderr || `biome ${command} printed nothing`);
      const report = JSON.parse(proc.stdout);
      if (report.summary?.diagnosticsNotPrinted) {
        throw new Failure(
          `biome ${command} left ${report.summary.diagnosticsNotPrinted} diagnostics out`,
        );
      }
      // A plugin that errors while it runs reports an `info` and nothing else. Measured, it would
      // look like a plugin with no files.
      const broken = report.diagnostics.find(
        (diag) => diag.category === "plugin" && !FAILS.has(diag.severity),
      );
      if (broken) {
        throw new Failure(
          `a plugin reported an ${broken.severity}, not a finding, in ${broken.location?.path}; ` +
            `fix it before baselining:\n${broken.message}`,
        );
      }
      return report.diagnostics.filter((diag) => FAILS.has(diag.severity));
    } finally {
      fs.rmSync(probe, { force: true });
    }
  };
  const withScope = (base, plugin) => ({
    ...base,
    overrides: [
      ...(base.overrides ?? []),
      { includes: scopes.get(plugin), plugins: [plugin] },
    ],
  });

  // Every rule and plugin at once: the built-in rules' files, and anything a baseline cannot hold.
  let everything = handConfig;
  for (const plugin of committed.plugins.keys())
    everything = withScope(everything, plugin);
  const rules = new Map();
  const pluginFiles = new Set();
  const other = [];
  for (const diag of run("check", everything)) {
    const file = diag.location?.path ?? "";
    if (diag.category.startsWith("lint/")) {
      const rule = diag.category.slice("lint/".length);
      rules.set(rule, (rules.get(rule) ?? new Set()).add(file));
    } else if (diag.category === "plugin") {
      pluginFiles.add(file);
    } else {
      other.push(`  ${diag.category}  ${file}`);
    }
  }
  if (other.length) {
    console.error(
      "NOT suppressible, fix these first (formatting, assists, config):",
    );
    for (const line of [...new Set(other)].sort()) console.error(line);
    return 1;
  }

  // Each plugin alone, since its findings do not say which plugin made them.
  const { plugins: _, ...unplugged } = handConfig;
  unplugged.overrides = handConfig.overrides?.map(({ plugins: __, ...o }) => o);
  const plugins = new Map();
  for (const plugin of [...scopes.keys()].sort()) {
    const files = new Set(
      run("lint", withScope(unplugged, plugin))
        .filter((diag) => diag.category === "plugin")
        .map((diag) => diag.location.path),
    );
    if (files.size || committed.plugins.has(plugin)) {
      plugins.set(plugin, { scope: scopes.get(plugin), files });
    }
  }
  const attributed = new Set(
    [...plugins.values()].flatMap(({ files }) => [...files]),
  );
  const unattributed = [...pluginFiles]
    .filter((file) => !attributed.has(file))
    .sort();
  if (unattributed.length) {
    console.error(
      "NOT suppressible, a plugin declared in a form this tool does not baseline:",
    );
    for (const file of unattributed) console.error(`  plugin  ${file}`);
    return 1;
  }

  if (checkOnly) {
    const keyed = (map) =>
      new Map(
        [...map].map(([plugin, { files }]) => [`plugin ${plugin}`, files]),
      );
    if (
      printDrift(
        new Map([...committed.rules, ...keyed(committed.plugins)]),
        new Map([...rules, ...keyed(plugins)]),
      )
    ) {
      return 1;
    }
    console.log("baseline consistent");
    return 0;
  }

  for (const [plugin, { scope }] of plugins) {
    if (committed.plugins.has(plugin)) continue;
    if (scope.some((glob) => glob.startsWith("!"))) {
      throw new Failure(
        `${plugin} is declared under a negated path; a baseline cannot add to it`,
      );
    }
    hand = undeclare(hand, plugin);
  }
  for (const rule of [...rules.keys()].sort())
    console.log(`${rule}: ${rules.get(rule).size} files`);
  for (const [plugin, { files }] of plugins)
    console.log(`plugin ${plugin}: ${files.size} files`);

  const entries = rules.size || plugins.size ? renderBlock(rules, plugins) : "";
  fs.writeFileSync(config, join(split(hand), entries));
  spawnSync(bin, ["check", "--write", path.basename(config)], {
    cwd: pkg,
    encoding: "utf8",
  });
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof Failure)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
