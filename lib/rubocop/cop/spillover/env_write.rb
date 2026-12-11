module RuboCop
  module Cop
    module Spillover
      # Flags a test that changes `ENV`: `ENV[...] =`, `||=` and the other assignment operators, and
      # the methods that write or remove keys. A write at a file's top level, outside any class,
      # method or block, is left alone: it runs once when the file loads, as
      # `ENV["RAILS_ENV"] ||= "test"` does in a test helper.
      #
      # @example
      #   # bad
      #   setup { ENV["STRIPE_KEY"] = "sk_test" }
      #   ENV.update("FEATURE" => "on")
      #
      #   # good
      #   ENV.stubs(:fetch).with("FEATURE").returns("on")
      class EnvWrite < Base
        MSG = "Do not change `ENV` in a test: the value leaks into the tests that run after it. " \
              "Pass the value in, or stub the read for this test only."
        RESTRICT_ON_SEND = %i[[]= store update merge! replace delete clear].freeze
        SCOPES = %i[class module sclass def defs block numblock itblock].freeze

        def_node_matcher :env?, "(const {nil? cbase} :ENV)"
        def_node_matcher :env_key?, "(send #env? :[] _)"

        def on_send(node)
          add_offense(node) if env?(node.receiver) && inside_code?(node)
        end

        # `ENV["KEY"] ||= value`, `&&=` and `+=` assign to an `ENV[...]` read.
        def on_or_asgn(node)
          add_offense(node) if env_key?(node.children.first) && inside_code?(node)
        end
        alias on_and_asgn on_or_asgn
        alias on_op_asgn on_or_asgn

        private

        def inside_code?(node)
          node.each_ancestor(*SCOPES).any?
        end
      end
    end
  end
end
