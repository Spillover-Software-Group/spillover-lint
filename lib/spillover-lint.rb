# Entry point RuboCop requires for `plugins: [spillover-lint]`.
require "rubocop"

require_relative "spillover_lint/version"
require_relative "spillover_lint/plugin"
require_relative "rubocop/cop/spillover"
