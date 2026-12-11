require "test_helper"
require "json"
require "stringio"
require "tmpdir"

# Runs the real `rubocop` command over a small app that loads the gem with `plugins:`, so the
# wiring and the default Include patterns are tested the way an app meets them. The app lives in
# a temporary folder because RuboCop also matches Include patterns against the absolute path.
class PluginTest < Minitest::Test
  FILES = {
    ".rubocop.yml" => "plugins:\n  - spillover-lint\nAllCops:\n  NewCops: disable\n  TargetRubyVersion: 3.4\n",
    "app/jobs/poll_job.rb" => "sleep 1\n",
    "test/jobs/poll_job_test.rb" => "sleep 1\n"
  }.freeze

  def test_cops_load_through_plugins_and_run_on_test_files_only
    assert_equal({ "test/jobs/poll_job_test.rb" => ["Spillover/Sleep"] }, offences_by_file)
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

  def run_rubocop(dir)
    out = StringIO.new
    $stdout = out
    Dir.chdir(dir) { RuboCop::CLI.new.run(%w[--cache false --format json --only Spillover]) }
    out.string
  ensure
    $stdout = STDOUT
  end
end
