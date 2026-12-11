# spillover-lint

Lint rules shared by the Spillover apps: RuboCop cops (a gem) and Biome rules (an npm package).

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
