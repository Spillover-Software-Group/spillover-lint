require "minitest/autorun"
require "yaml"
require "spillover-lint"

# Runs one cop over a snippet with the cop's settings from config/default.yml, so a test sees the
# cop the way an app does, Include patterns included.
class CopTest < Minitest::Test
  DEFAULTS = YAML.safe_load_file(File.expand_path("../../config/default.yml", __dir__), aliases: true)
  RUBY_VERSION_TARGET = 3.4

  def self.cop(cop_class) = define_method(:cop_class) { cop_class }

  def offenses(source, file: "test/models/thing_test.rb")
    name = cop_class.badge.to_s
    config = RuboCop::Config.new(
      { "AllCops" => { "TargetRubyVersion" => RUBY_VERSION_TARGET }, name => DEFAULTS.fetch(name) },
      File.join(Dir.pwd, ".rubocop.yml")
    )
    processed = RuboCop::ProcessedSource.new(source.dup, RUBY_VERSION_TARGET, file)
    flunk("does not parse: #{processed.diagnostics.map(&:message)}") unless processed.valid_syntax?
    RuboCop::Cop::Team.new([cop_class.new(config)], config, raise_error: true).investigate(processed).offenses
  end

  # Line numbers of the offences, for a snippet whose offending lines are known.
  def offense_lines(source, **)
    offenses(source, **).map(&:line)
  end

  def assert_clean(source, **)
    assert_empty offenses(source, **).map { |offense| "#{offense.line}: #{offense.message}" }
  end
end
