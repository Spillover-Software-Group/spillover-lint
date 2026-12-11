module RuboCop
  module Cop
    module Spillover
      # Flags a mock expectation on a logger: `Rails.logger.expects(...)`, `logger.expects(...)`,
      # or `expects` on any variable or method whose name ends in `logger`.
      #
      # @example
      #   # bad
      #   Rails.logger.expects(:error).with(regexp_matches(/failed/))
      #   SyncJob.perform_now(account)
      #
      #   # good
      #   SyncJob.perform_now(account)
      #   assert_equal "failed", account.reload.sync_status
      class LoggerExpectation < Base
        MSG = "Do not assert on log calls: assert on an outcome a caller or a person sees, such " \
              "as a return value, a saved record or a response."
        RESTRICT_ON_SEND = %i[expects].freeze

        def on_send(node)
          add_offense(node.loc.selector) if logger?(node.receiver)
        end

        private

        def logger?(receiver)
          name =
            case receiver&.type
            when :send, :csend then receiver.method_name
            when :lvar, :ivar, :cvar, :gvar then receiver.children.first
            end
          name.to_s.downcase.end_with?("logger")
        end
      end
    end
  end
end
