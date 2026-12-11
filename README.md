# spillover-lint

Lint rules shared by the Spillover apps: RuboCop cops (a gem) and Biome rules (an npm package).

## Biome rules (the npm package `@spillover/lint`)

Four rules for test code, written as Biome plugins (GritQL), in `biome/`:

| Rule | Flags |
|---|---|
| `no-raised-timeout` | a raised limit: a test's or a hook's timeout, a poll's, Testing Library's `waitFor`, `waitForElementToBeRemoved` and `find*By*` waits, and `testTimeout`, `hookTimeout` or `asyncUtilTimeout` anywhere |
| `node/no-raised-timeout` | the same, for a package without Testing Library: test, hook and poll limits only |
| `no-self-advancing-clock` | a fake clock that follows the real one (`shouldAdvanceTime`) |
| `focus-in-wait-for` | a focus assertion made at once, and a negated focus check anywhere |
| `no-mock-delay` | a `delay` in a test, other than `null`, `Number.POSITIVE_INFINITY`, and `0` in `defaultOptions` |

The messages name no repo's helper: each repo's `AGENTS.md` names its own.

### Using them

Add the package as a dev dependency, pinned to a tag (the lockfile pins the commit), and load
each rule in the override that covers your tests. Biome needs the path from the package folder,
starting with `./node_modules/`; a bare package name fails with "Cannot read file", and so does a
checkout that has not run `npm install` since the dependency was added.

```jsonc
{
  "overrides": [
    {
      "includes": ["test/**"],
      "plugins": [
        "./node_modules/@spillover/lint/biome/no-raised-timeout.grit",
        "./node_modules/@spillover/lint/biome/no-self-advancing-clock.grit"
      ]
    }
  ]
}
```

A Node package loads `biome/node/no-raised-timeout.grit` instead. Both forms answer to the same
suppression name, `lint/plugin/no-raised-timeout`.

knip does not see a dependency named only in `biome.jsonc`: add `@spillover/lint` to
`ignoreDependencies` in `knip.jsonc`, with that reason.

### The canary

A plugin fails open: a pattern that stops matching in your Biome reports nothing, one that errors
while it runs reports only an `info`, and an override whose `includes` misses your tests reports
nothing. So each consumer keeps one small file inside
the rules' override with one suppressed line per rule it loads. When a rule stops matching there,
its suppression goes unused and `biome check --error-on-warnings` fails. Keep only the lines for
the rules you load, and name the file so your test runner never picks it up (here,
`test/lint/canary.js`):

<!-- canary -->
```js
// One line per shared rule this package loads, each under a suppression. If a rule stops
// loading, or its override stops covering this folder, the suppression goes unused and
// `biome check --error-on-warnings` fails.
// biome-ignore lint/plugin/no-raised-timeout: canary
vi.setConfig({ testTimeout: 1 });
// biome-ignore lint/plugin/no-self-advancing-clock: canary
vi.useFakeTimers({ shouldAdvanceTime: true });
// biome-ignore lint/plugin/focus-in-wait-for: canary
expect(document.body).toHaveFocus();
// biome-ignore lint/plugin/no-mock-delay: canary
export const delayed = { delay: 1 };
```

The full cases for each rule live here, in `test/js/fixtures/`, and `npm test` asserts each rule
flags exactly the lines its fixture marks.

### The baseline tool

`biome-baseline <package-dir> [--check]` writes, at the end of the `overrides` array in the
package's `biome.jsonc`, the files that already break each rule, so a rule can be turned on before
the old code is fixed. Only findings that fail `biome check --error-on-warnings` count: an `info`
is left out. A built-in rule's entry switches it off for its files. A plugin cannot be switched off
per file, so it gets one override listing its files as negated paths, and that override becomes
the plugin's only declaration (the tool takes it out of the hand-written override). `--check`
writes nothing and exits non-zero when the committed block and the code disagree, either way. A
plugin that cannot load, or that errors while it runs, stops the tool in both modes. Read the
header of `bin/biome-baseline.js` for the details.

Moving a plugin into its generated entry has a cost: the entry's `includes` start as a copy of the
hand-written override's, and from then on the copy is the plugin's scope. A later edit to the
hand-written override's `includes` does not reach the plugin, and `--check` cannot see the
difference. To change a baselined plugin's scope, edit the globs without `!` in its generated
entry, then run the tool again: it keeps those globs and rewrites the `!` paths.

```shell
npx biome-baseline .          # regenerate
npx biome-baseline . --check  # compare
```

### Working on this package

```shell
npm ci
npm run check   # Biome over the package, read-only
npm test        # each rule over its fixture, the canary, the baseline tool
```

Node is pinned in `mise.toml`. The package carries only `biome/`, the tool, this README and
`package.json` (the `files` field): the Ruby half never reaches npm.
