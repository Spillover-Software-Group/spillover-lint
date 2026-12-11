require_relative "lib/spillover_lint/version"

Gem::Specification.new do |spec|
  spec.name = "spillover-lint"
  spec.version = SpilloverLint::VERSION
  spec.authors = ["Spillover Software Group"]
  spec.summary = "RuboCop cops for the Spillover test rules"
  spec.homepage = "https://github.com/Spillover-Software-Group/spillover-lint"
  spec.required_ruby_version = ">= 3.4"

  # The Ruby half only: the repo also holds the Biome rules, which ship as an npm package.
  spec.files = Dir["lib/**/*.rb", "config/default.yml", "README.md"]

  spec.metadata["default_lint_roller_plugin"] = "SpilloverLint::Plugin"

  spec.add_dependency "lint_roller", "~> 1.1"
  # 1.72 is the first RuboCop that loads plugins through lint_roller.
  spec.add_dependency "rubocop", ">= 1.72", "< 2"
end
