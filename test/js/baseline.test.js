import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { biome, run, TOOL, tempPackage, writeFiles } from "./helpers.js";

const plugin = (call) =>
  `language js\n\n\`${call}\` as $call where {\n  register_diagnostic(span=$call, message="no ${call}", severity="error")\n}\n`;

// A package whose hand-written config, formatted as Biome writes it, turns on one built-in rule (at
// `level`) and declares two installed plugins for its tests, with `files` on top. `after` is config
// text that follows the `overrides` array.
function baselinePackage(t, files, { level = "error", after = "" } = {}) {
  const dir = tempPackage(t, {
    "biome.jsonc": `{
  // Written by hand: the tool keeps this comment.
  "assist": { "enabled": false },
  "linter": {
    "enabled": true,
    "rules": { "preset": "none", "suspicious": { "noDebugger": "${level}" } }
  },
  "overrides": [
    {
      "includes": ["test/**"],
      "plugins": ["./node_modules/lint/no-foo.grit", "./node_modules/lint/no-bar.grit"]
    }
  ]${after}
}
`,
    "node_modules/lint/no-foo.grit": plugin("foo()"),
    "node_modules/lint/no-bar.grit": plugin("bar()"),
    "test/clean.test.js": "ok();\n",
    ...files,
  });
  biome(dir, "format", "--write", "biome.jsonc");
  return dir;
}

const tool = (dir, ...args) => run(dir, process.execPath, TOOL, ".", ...args);
const config = (dir) => fs.readFileSync(path.join(dir, "biome.jsonc"), "utf8");
// The config as data. Its comments are whole lines, as Biome formats them.
const parsed = (dir) =>
  JSON.parse(
    config(dir)
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/,(\s*[\]}])/g, "$1"),
  );

// Where `biome check --error-on-warnings` finds something: file and category, sorted.
function failures(dir) {
  const proc = biome(
    dir,
    "check",
    "--error-on-warnings",
    "--reporter=json",
    ".",
  );
  if (!proc.stdout.trim()) throw new Error(proc.stderr);
  return JSON.parse(proc.stdout)
    .diagnostics.map((diag) => `${diag.location.path} ${diag.category}`)
    .sort();
}

function baselined(t, files) {
  const dir = baselinePackage(t, files);
  const proc = tool(dir);
  assert.equal(proc.status, 0, proc.stderr);
  return dir;
}

test("a built-in rule's files are excused by the baseline", (t) => {
  const dir = baselined(t, { "src/a.js": "debugger;\n" });

  assert.deepEqual(failures(dir), []);
});

test("a built-in rule's baseline reads back as consistent", (t) => {
  const dir = baselined(t, { "src/a.js": "debugger;\n" });

  assert.equal(tool(dir, "--check").stdout, "baseline consistent\n");
});

test("a plugin's files are excused by the baseline", (t) => {
  const dir = baselined(t, { "test/a.test.js": "foo();\n" });

  assert.deepEqual(failures(dir), []);
});

test("a baselined plugin is declared once, with its files as negated paths", (t) => {
  const dir = baselined(t, { "test/a.test.js": "foo();\n" });
  const { overrides } = parsed(dir);

  assert.deepEqual(
    overrides.map((override) => override.plugins),
    [["./node_modules/lint/no-bar.grit"], ["./node_modules/lint/no-foo.grit"]],
  );
  assert.deepEqual(overrides[1].includes, ["test/**", "!test/a.test.js"]);
});

test("a plugin's baseline reads back as consistent", (t) => {
  const dir = baselined(t, { "test/a.test.js": "foo();\n" });

  assert.equal(tool(dir, "--check").stdout, "baseline consistent\n");
});

test("a baselined plugin still flags a file it does not list", (t) => {
  const dir = baselined(t, { "test/a.test.js": "foo();\n" });
  writeFiles(dir, { "test/b.test.js": "foo();\n" });

  assert.deepEqual(failures(dir), ["test/b.test.js plugin"]);
});

test("the hand-written part keeps its comments", (t) => {
  const dir = baselined(t, {
    "test/a.test.js": "foo();\n",
    "src/a.js": "debugger;\n",
  });

  assert.match(
    config(dir),
    /\/\/ Written by hand: the tool keeps this comment\./,
  );
});

test("a file that breaks two plugins is excused from each one alone", (t) => {
  const dir = baselined(t, {
    "test/both.test.js": "foo();\nbar();\n",
    "test/foo.test.js": "foo();\n",
    "test/bar.test.js": "bar();\n",
  });
  writeFiles(dir, {
    "test/foo.test.js": "foo();\nbar();\n",
    "test/bar.test.js": "bar();\nfoo();\n",
  });

  assert.deepEqual(failures(dir), [
    "test/bar.test.js plugin",
    "test/foo.test.js plugin",
  ]);
});

test("regenerating an up-to-date baseline changes nothing", (t) => {
  const dir = baselined(t, {
    "test/a.test.js": "foo();\nbar();\n",
    "test/[id].test.js": "foo();\n",
    "src/a.js": "debugger;\n",
  });
  const first = config(dir);

  assert.equal(tool(dir).status, 0);
  assert.equal(config(dir), first);
});

test("a plugin whose files are all fixed stays declared", (t) => {
  const dir = baselined(t, { "test/a.test.js": "foo();\n" });
  writeFiles(dir, { "test/a.test.js": "ok();\n" });
  assert.equal(tool(dir).status, 0);
  writeFiles(dir, { "test/b.test.js": "foo();\n" });

  assert.deepEqual(failures(dir), ["test/b.test.js plugin"]);
});

test("a baselined plugin's scope is read from its generated entry", (t) => {
  const dir = baselined(t, {
    "test/a.test.js": "foo();\n",
    "spec/b.js": "foo();\n",
  });
  const text = config(dir);
  const at = text.lastIndexOf('"test/**"');
  writeFiles(dir, {
    "biome.jsonc": `${text.slice(0, at)}"test/**", "spec/**"${text.slice(at + '"test/**"'.length)}`,
  });

  assert.equal(
    tool(dir, "--check").stdout,
    "plugin ./node_modules/lint/no-foo.grit\n  add     spec/b.js  (breaks the rule and is not baselined)\n",
  );
});

test("a file whose path holds glob characters is excused exactly", (t) => {
  const dir = baselined(t, { "test/[id].test.js": "foo();\n" });
  writeFiles(dir, { "test/i.test.js": "foo();\n" });

  assert.deepEqual(failures(dir), ["test/i.test.js plugin"]);
});

for (const kind of [
  {
    name: "built-in rule",
    rule: "suspicious/noDebugger",
    file: "src/a.js",
    added: "src/b.js",
    breaks: "debugger;\n",
  },
  {
    name: "plugin",
    rule: "plugin ./node_modules/lint/no-foo.grit",
    file: "test/a.test.js",
    added: "test/b.test.js",
    breaks: "foo();\n",
  },
]) {
  test(`--check fails on a file that newly breaks a ${kind.name}`, (t) => {
    const dir = baselined(t, { [kind.file]: kind.breaks });
    writeFiles(dir, { [kind.added]: kind.breaks });
    const proc = tool(dir, "--check");

    assert.equal(proc.status, 1);
    assert.equal(
      proc.stdout,
      `${kind.rule}\n  add     ${kind.added}  (breaks the rule and is not baselined)\n`,
    );
  });

  test(`--check fails on a listed file that no longer breaks a ${kind.name}`, (t) => {
    const dir = baselined(t, { [kind.file]: kind.breaks });
    writeFiles(dir, { [kind.file]: "ok();\n" });
    const proc = tool(dir, "--check");

    assert.equal(proc.status, 1);
    assert.equal(
      proc.stdout,
      `${kind.rule}\n  remove  ${kind.file}  (baselined and no longer breaks the rule)\n`,
    );
  });
}

test("--check names a hand-declared plugin's files before its first baseline", (t) => {
  const dir = baselinePackage(t, { "test/a.test.js": "foo();\n" });
  const proc = tool(dir, "--check");

  assert.equal(proc.status, 1);
  assert.equal(
    proc.stdout,
    "plugin ./node_modules/lint/no-foo.grit\n  add     test/a.test.js  (breaks the rule and is not baselined)\n",
  );
});

test("the block goes at the end of the overrides array when other keys follow it", (t) => {
  const dir = baselinePackage(
    t,
    { "src/a.js": "debugger;\n", "test/a.test.js": "foo();\n" },
    { after: ',\n  "vcs": { "enabled": false }' },
  );
  assert.equal(tool(dir).status, 0);
  const text = config(dir);

  assert.deepEqual(
    {
      overridesKeys: text.match(/"overrides"/g).length,
      keys: Object.keys(parsed(dir)),
      entries: parsed(dir).overrides.length,
      failures: failures(dir),
      check: tool(dir, "--check").stdout,
    },
    {
      overridesKeys: 1,
      keys: ["assist", "linter", "overrides", "vcs"],
      entries: 3,
      failures: [],
      check: "baseline consistent\n",
    },
  );
});

test("a finding that does not fail the check is not baselined", (t) => {
  const dir = baselinePackage(
    t,
    { "src/a.js": "debugger;\n" },
    { level: "info" },
  );

  assert.equal(tool(dir, "--check").stdout, "baseline consistent\n");
});

for (const broken of [
  { name: "a missing plugin file", grit: null },
  {
    name: "a plugin that does not compile",
    grit: 'language js\n\nJsNoSuchNode() as $x where {\n  register_diagnostic(span=$x, message="x")\n}\n',
  },
  {
    name: "a plugin that errors while it runs",
    grit: 'language js\n\n`foo()` as $x where {\n  $x <: r"[",\n  register_diagnostic(span=$x, message="x")\n}\n',
  },
]) {
  for (const args of [[], ["--check"]]) {
    test(`${broken.name} stops the tool${args.length ? " in --check" : ""}`, (t) => {
      const dir = baselinePackage(t, { "test/a.test.js": "foo();\n" });
      const grit = path.join(dir, "node_modules", "lint", "no-foo.grit");
      if (broken.grit) fs.writeFileSync(grit, broken.grit);
      else fs.rmSync(grit);
      const before = config(dir);
      const proc = tool(dir, ...args);

      assert.deepEqual(
        { status: proc.status, stdout: proc.stdout, config: config(dir) },
        { status: 1, stdout: "", config: before },
      );
    });
  }
}
