# spillover-lint

Lint rules shared by the Spillover apps: RuboCop cops (a gem) and Biome rules (an npm package).

## Biome rules (the npm package `@spillover/lint`)

Fourteen rules for test code, written as Biome plugins (GritQL), in `biome/`. Each message names
the team testing rule it enforces, by its number, and the fix.

| Rule | Testing rule | Flags |
|---|---|---|
| `no-raised-timeout` | 14 | a raised limit: a test's or a hook's timeout (`aroundEach`, `aroundAll`, `onTestFinished` and `onTestFailed` included), a poll's (`vi.waitFor`, `vi.waitUntil`, `expect.poll`), Testing Library's `waitFor`, `waitForElementToBeRemoved` and `find*By*` waits, `vi.setConfig` given options it cannot read, and `testTimeout`, `hookTimeout` or `asyncUtilTimeout` anywhere. Options a test or a wait takes by a name the file declares as an object are read, and pass unless they hold a `timeout`; any other name, and a spread, is flagged. A hook takes a limit or nothing, so any name there is flagged |
| `node/no-raised-timeout` | 14 | the same, for a package without Testing Library: test, hook, poll and config limits only |
| `no-self-advancing-clock` | 16 | a fake clock that follows the real one (`shouldAdvanceTime`) |
| `focus-in-wait-for` | 17 | a focus assertion made at once, and a negated focus check anywhere |
| `no-mock-delay` | 17 | a `delay` in a test, other than `null`, `Number.POSITIVE_INFINITY`, and `0` in `defaultOptions` |
| `no-sibling-mock` | 1 | `vi.mock` or `vi.doMock` of the repo's own code: a relative path, or one through `@/`, `@t/`, `@tests/`, `src/`, `/src/` or a `#` subpath import, as a string or as `import(...)`; a package name is a boundary and passes |
| `no-not-to-throw` | 5 | `not.toThrow()` and `not.toThrowError()`, on a function or through `resolves` |
| `no-get-by-to-be-defined` | 5 | `toBeDefined()` on a `getBy*`, `getAllBy*`, `queryBy*` or `queryAllBy*` query, bare or on any object; an awaited `findBy*` passes |
| `no-query-selector` | 6 | `querySelector` or `querySelectorAll` on `container`, `baseElement` (bare or read off a render's result), `document` or `document.body` |
| `no-class-assertion` | 6 | `toHaveClass`, and `classList.contains` or `className` read inside `expect(...)` |
| `no-sleep` | 7 | a `new Promise` whose executor calls `setTimeout` with a delay other than 0 and never clears it, `await setTimeout(...)` from `node:timers/promises`, and `await sleep(...)`, `await wait(...)` or `await delay(...)` as a statement of its own |
| `no-console-silence-outside-test` | 10 | `vi.spyOn(console, ...)` given an implementation or a return value in a hook, a `describe` body or at a file's top level; inside an `it`, a `test` or a helper function it passes |
| `no-bare-fake-timers` | 16 | `vi.useFakeTimers()` with no options; any options object passes |
| `no-unawaited-find` | 17 | a `findBy*` or `findAllBy*` query as a statement of its own, or passed to `expect(...)` in a statement nothing awaits |
| `no-env-write` | 18 | a write to `process.env`: any assignment, `delete`, or `Object.assign(process.env, ...)` |

The messages name no repo's helper: each repo's `AGENTS.md` names its own. The testing rules are
the team's numbered list, which every repo's `AGENTS.md` carries.

Two of the team's checks are Biome's own rules and need no plugin. Turn them on in the override
that covers your tests: `suspicious/noFocusedTests` (`.only`, which runs one test and drops the
rest without a failure) and `suspicious/noSkippedTests` (`.skip`; rule 19: a test that could not
run fails the run).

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
import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// biome-ignore lint/plugin/no-raised-timeout: canary
vi.setConfig({ testTimeout: 1 });
// biome-ignore lint/plugin/no-self-advancing-clock: canary
vi.useFakeTimers({ shouldAdvanceTime: true });
// biome-ignore lint/plugin/no-bare-fake-timers: canary
vi.useFakeTimers();
// biome-ignore lint/plugin/no-mock-delay: canary
vi.fn(() => ({ delay: 1 }));
// biome-ignore lint/plugin/no-sibling-mock: canary
vi.mock("./canary.js");
// biome-ignore lint/plugin/no-env-write: canary
process.env.CANARY = "1";

beforeEach(() => {
  // biome-ignore lint/plugin/no-console-silence-outside-test: canary
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

it("holds the lines that must sit in a test", async () => {
  // biome-ignore lint/plugin/focus-in-wait-for: canary
  expect(document.body).toHaveFocus();
  // biome-ignore lint/plugin/no-not-to-throw: canary
  expect(() => undefined).not.toThrow();
  // biome-ignore lint/plugin/no-get-by-to-be-defined: canary
  expect(screen.getByRole("main")).toBeDefined();
  // biome-ignore lint/plugin/no-query-selector: canary
  document.querySelector("main");
  // biome-ignore lint/plugin/no-class-assertion: canary
  expect(document.body).toHaveClass("canary");
  // biome-ignore lint/plugin/no-sleep: canary
  await new Promise((resolve) => setTimeout(resolve, 1));
  // biome-ignore lint/plugin/no-unawaited-find: canary
  screen.findByRole("main");
});
```

The canary passes Biome's recommended rules, its own test rules (`noMisplacedAssertion`,
`noExportsInTest`) and `noUndeclaredVariables`: it imports what it uses, so it works in a package
that declares no test globals. When you drop a line, drop the imports only it used: a package
without Testing Library drops the two `screen` lines and their import.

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

## Ruby: the RuboCop cops

The gem `spillover-lint` is a RuboCop plugin. Its cops, department `Spillover`, run on test files
only (`test/**/*.rb`, `spec/**/*.rb`), except `Spillover/MigrationTimestamp`, which runs on
migrations (`db/migrate/**/*.rb`, `db/*_migrate/**/*.rb`). The paths start at the app's root, the
folder that holds `.rubocop.yml`.

| Cop | Flags |
|---|---|
| `Spillover/AssertNothingRaised` | `assert_nothing_raised` |
| `Spillover/AssertResponseAlone` | a test whose only assertion is `assert_response :success` (or `:ok`, `200`); assertions are counted as `Minitest/NoAssertions` counts them, and a mock `expects` or `expect` counts as one |
| `Spillover/CredentialsStub` | `stubs`, `expects` or `stub` on `Rails.application` for `:credentials` or `:secrets`, or on anything read through them |
| `Spillover/DeleteAllInSetup` | `destroy_all` or `delete_all` on a constant, or on its `.all` or `.unscoped`, inside `setup do`, `def setup`, `def before_setup`, `before do` or `before_all do`; a scoped delete such as `account.devices.destroy_all` is left alone |
| `Spillover/EnvWrite` | `ENV[...] =`, `||=` and the other assignment operators, `ENV.store`, `update`, `merge!`, `replace`, `delete` and `clear`; a write at a file's top level (outside any class, method or block) is left alone, because it runs once when the file loads |
| `Spillover/LoggerExpectation` | `expects` on a logger: `Rails.logger`, `logger`, or any variable or method whose name ends in `logger` |
| `Spillover/MigrationTimestamp` | a migration stamp ending in `000000` or `120000`, or one that is not a real UTC time; a migration copied from an engine (`<stamp>_<name>.<engine>.rb`) is left alone |
| `Spillover/PrivateAccess` | `send` or `__send__` with a literal method name, `instance_variable_get`, `instance_variable_set`, `remove_instance_variable` |
| `Spillover/Sleep` | `sleep` or `Kernel.sleep` |

### Using it in an app

Add the gem to the Gemfile group that holds `rubocop-minitest`, pinned by tag, so production
installs that leave out the development and test groups never fetch it:

```ruby
gem "spillover-lint", github: "Spillover-Software-Group/spillover-lint", tag: "rb-vX.Y.Z", require: false
```

Then list it under `plugins:` in `.rubocop.yml`, beside the others:

```yaml
plugins:
  - rubocop-minitest
  - spillover-lint
```

Every cop is on once the plugin loads. Switch one off, or narrow it, in the app's own
`.rubocop.yml`.

### Listing the files that already break a cop

Regenerating the whole `.rubocop_todo.yml` rewrites its hand-written header and can switch a rule
off, so generate entries for these cops alone and append them:

```shell
cp .rubocop_todo.yml /tmp/rubocop_todo.yml
bundle exec rubocop --auto-gen-config --auto-gen-only-exclude --exclude-limit 1000 \
  --no-offense-counts --no-auto-gen-timestamp --only Spillover
sed -n '/^Spillover\//,$p' .rubocop_todo.yml > /tmp/spillover_todo.yml
cp /tmp/rubocop_todo.yml .rubocop_todo.yml
printf '\n' >> .rubocop_todo.yml
cat /tmp/spillover_todo.yml >> .rubocop_todo.yml
```

The `--exclude-limit` must be above the number of files any one cop flags: past it, the generator
writes `Enabled: false` for that cop instead of a file list. In an app with no `.rubocop_todo.yml`,
skip the copying: the generated file is the whole todo, and the generator adds
`inherit_from: .rubocop_todo.yml` to the top of `.rubocop.yml`.

### Working on the cops

The Ruby pin is in `mise.toml`. Run the suite with `bundle exec rake test`. The lockfile holds the
newest RuboCop the apps use; the suite must also pass on the oldest, and on each Ruby the apps
pin. To run it on another pair, point `BUNDLE_GEMFILE` at a Gemfile outside the repo that names
them:

```ruby
source "https://rubygems.org"
gemspec path: "/path/to/spillover-lint"
gem "minitest"
gem "rake"
gem "rubocop", "<oldest pinned>"
gem "rubocop-ast", "<the rubocop-ast that app locks with it>"
```

`gem build spillover-lint.gemspec` packs the Ruby half only: `lib/`, `config/default.yml` and this
README.
