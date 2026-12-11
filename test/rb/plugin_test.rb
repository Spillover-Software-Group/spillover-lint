require "test_helper"
require "json"
require "open3"
require "tmpdir"

# Runs the real `rubocop` command over a small app that loads the gem with `plugins:`, so the
# wiring and the default Include patterns are tested the way an app meets them. The app lives in
# a temporary folder because RuboCop also matches Include patterns against the absolute path.
class PluginTest < Minitest::Test
  FILES = {
    ".rubocop.yml" => "plugins:\n  - spillover-lint\nAllCops:\n  NewCops: disable\n  TargetRubyVersion: 3.4\n",
    "app/jobs/poll_job.rb" => "sleep 1\n",
    "lib/tasks/20261211120000_backfill.rb" => "sleep 1\n",
    "test/jobs/poll_job_test.rb" => "sleep 1\n",
    "db/migrate/20261211120000_add_slug.rb" => "class AddSlug; end\n"
  }.freeze

  def test_cops_load_through_plugins_and_run_only_where_configured
    expected = {
      "db/migrate/20261211120000_add_slug.rb" => ["Spillover/MigrationTimestamp"],
      "test/jobs/poll_job_test.rb" => ["Spillover/Sleep"]
    }
    assert_equal expected, offences_by_file
  end

  def test_every_cop_has_default_settings
    registered = RuboCop::Cop::Registry.global.select { |cop| cop.department == :Spillover }.map(&:cop_name)
    assert_equal CopTest::DEFAULTS.keys.sort, registered.sort
  end

  private

  def offences_by_file
    Dir.mktmpdir do |dir|
      FILES.each do |path, source|
        FileUtils.mkdir_p(File.dirname(File.join(dir, path)))
        File.write(File.join(dir, path), source)
      end
      report = JSON.parse(run_rubocop(dir))
      report["files"].reject { |file| file["offenses"].empty? }
                     .to_h { |file| [file["path"], file["offenses"].map { |offense| offense["cop_name"] }] }
    end
  end

  # A separate process, so no configuration RuboCop cached for this suite's own folder leaks in.
  def run_rubocop(dir)
    command = [Gem.ruby, Gem.bin_path("rubocop", "rubocop"), *%w[--cache false --format json --only Spillover]]
    out, err, status = Open3.capture3(*command, chdir: dir)
    assert_includes [0, 1], status.exitstatus, "rubocop failed: #{err}"
    out
  end
end
