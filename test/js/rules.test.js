import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { findings, pluginsOnly, ROOT, tempPackage } from "./helpers.js";

const MARK = /\/\/ biome-ignore lint\/plugin\/([\w-]+):/;

// Every rule the package ships, as its path under biome/ without the extension.
const rules = fs
  .readdirSync(path.join(ROOT, "biome"), { recursive: true })
  .filter((file) => file.endsWith(".grit"))
  .map((file) => file.slice(0, -".grit".length))
  .sort();

const rulePath = (rule) => path.join(ROOT, "biome", `${rule}.grit`);

test("the package ships fourteen rules, one in two forms", () => {
  assert.deepEqual(rules, [
    "focus-in-wait-for",
    "no-bare-fake-timers",
    "no-class-assertion",
    "no-console-silence-outside-test",
    "no-env-write",
    "no-get-by-to-be-defined",
    "no-mock-delay",
    "no-not-to-throw",
    "no-query-selector",
    "no-raised-timeout",
    "no-self-advancing-clock",
    "no-sibling-mock",
    "no-sleep",
    "no-unawaited-find",
    "node/no-raised-timeout",
  ]);
});

for (const rule of rules) {
  test(`biome/${rule}.grit names the testing rule it enforces in every message`, () => {
    const messages = [
      ...fs.readFileSync(rulePath(rule), "utf8").matchAll(/message="(.*?)"/g),
    ].map((match) => match[1]);

    assert.ok(messages.length > 0);
    for (const message of messages)
      assert.match(message, /^Testing rule \d+: /);
  });
}

for (const rule of rules) {
  test(`biome/${rule}.grit flags exactly the lines its fixture marks`, (t) => {
    const fixture = fs.readFileSync(
      path.join(ROOT, "test", "js", "fixtures", `${rule}.fixture.js`),
      "utf8",
    );
    const expected = fixture.split("\n").flatMap((line, i) => {
      const mark = line.match(MARK);
      return mark ? [{ path: "fixture.js", line: i + 2, rule: mark[1] }] : [];
    });
    // The marks become plain comments, so what the rule flags is reported instead of suppressed.
    const dir = tempPackage(t, {
      "fixture.js": fixture.replaceAll("// biome-ignore", "// expected"),
      "biome.json": pluginsOnly([rulePath(rule)]),
    });

    assert.ok(expected.length > 0);
    assert.deepEqual(findings(dir, path.basename(rule)), expected);
  });
}

// The canary a consumer keeps, read from the README so the two never differ.
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
const canary = readme.match(/<!-- canary -->\n```js\n([\s\S]*?)```/)[1];
const canaryRules = [...canary.matchAll(new RegExp(MARK, "g"))].map(
  (mark) => mark[1],
);
// Where a consumer keeps it: under its tests, so the test rules below apply.
const CANARY = "test/lint/canary.js";

// Biome's own rules for test code, which every consumer runs over the canary with the plugins.
const testRules = {
  correctness: { noUndeclaredVariables: "error" },
  suspicious: { noExportsInTest: "error", noMisplacedAssertion: "error" },
};

for (const forms of [
  { name: "browser", noRaisedTimeout: "no-raised-timeout" },
  { name: "Node", noRaisedTimeout: "node/no-raised-timeout" },
]) {
  const loaded = canaryRules.map((rule) =>
    rulePath(rule === "no-raised-timeout" ? forms.noRaisedTimeout : rule),
  );

  test(`the README's canary is clean under every rule it names, ${forms.name} form`, (t) => {
    const dir = tempPackage(t, {
      [CANARY]: canary,
      "biome.json": pluginsOnly(loaded),
    });

    assert.deepEqual(findings(dir), []);
  });

  test(`the README's canary is clean under Biome's recommended and test rules, ${forms.name} form`, (t) => {
    const dir = tempPackage(t, {
      [CANARY]: canary,
      "biome.json": JSON.stringify({
        linter: {
          enabled: true,
          rules: { preset: "recommended", ...testRules },
        },
        formatter: { enabled: false },
        assist: { enabled: false },
        plugins: loaded,
      }),
    });

    assert.deepEqual(findings(dir), []);
  });
}

for (const missing of canaryRules) {
  test(`the README's canary fails when ${missing} is not loaded`, (t) => {
    const loaded = canaryRules.filter((rule) => rule !== missing).map(rulePath);
    const dir = tempPackage(t, {
      [CANARY]: canary,
      "biome.json": pluginsOnly(loaded),
    });
    const markLine =
      canary
        .split("\n")
        .findIndex((line) => line.includes(`lint/plugin/${missing}:`)) + 1;

    assert.deepEqual(findings(dir), [
      { path: CANARY, line: markLine, rule: "suppressions/unused" },
    ]);
  });
}
