module RuboCop
  module Cop
    module Spillover
      # Flags a real `sleep` in test code. A stubbed `sleep` (`stubs(:sleep)`) or an injected
      # sleeper that does not wait is fine: neither calls `sleep`.
      #
      # @example
      #   # bad
      #   sleep 1
      #   Kernel.sleep(0.1)
      #
      #   # good
      #   Retrier.new(sleeper: ->(_seconds) {}).call
      class Sleep < Base
        MSG = "Do not sleep in a test: inject the sleeper or clock and pass one that does not " \
              "wait, or wait for the outcome itself."
        RESTRICT_ON_SEND = %i[sleep].freeze

        def_node_matcher :kernel_sleep?, "(send {nil? (const {nil? cbase} :Kernel)} :sleep ...)"

        def on_send(node)
          add_offense(node) if kernel_sleep?(node)
        end
      end
    end
  end
end
