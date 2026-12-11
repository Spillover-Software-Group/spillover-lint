module RuboCop
  module Cop
    module Spillover
      # Flags `assert_nothing_raised`, which passes for any code that returns.
      #
      # @example
      #   # bad
      #   assert_nothing_raised { report.deliver }
      #
      #   # good
      #   report.deliver
      #   assert_equal 1, ActionMailer::Base.deliveries.size
      class AssertNothingRaised < Base
        MSG = "`assert_nothing_raised` passes for any code that returns: run the code and assert " \
              "on its result or on what it changed."
        RESTRICT_ON_SEND = %i[assert_nothing_raised].freeze

        def on_send(node)
          add_offense(node.loc.selector) unless node.receiver
        end
      end
    end
  end
end
