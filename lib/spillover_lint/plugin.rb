require "lint_roller"

module SpilloverLint
  # Hands RuboCop the cops' default configuration when an app lists `spillover-lint` under `plugins:`.
  class Plugin < LintRoller::Plugin
    def about
      LintRoller::About.new(
        name: "spillover-lint",
        version: VERSION,
        homepage: "https://github.com/Spillover-Software-Group/spillover-lint",
        description: "RuboCop cops for the Spillover test rules"
      )
    end

    def supported?(context)
      context.engine == :rubocop
    end

    def rules(_context)
      LintRoller::Rules.new(
        type: :path,
        config_format: :rubocop,
        value: File.expand_path("../../config/default.yml", __dir__)
      )
    end
  end
end
