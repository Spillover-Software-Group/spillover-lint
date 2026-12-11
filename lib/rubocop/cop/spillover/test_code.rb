module RuboCop
  module Cop
    module Spillover
      # Recognises Minitest and Active Support test structure: test cases, setup hooks and
      # assertions. Assertions are counted the way `Minitest/NoAssertions` counts them, plus mock
      # expectations, which fail the test when they are not met.
      module TestCode
        SETUP_METHODS = %i[setup before_setup].freeze
        SETUP_BLOCKS = %i[setup before before_all].freeze
        MOCK_EXPECTATIONS = %i[expects expect].freeze

        private

        # `def test_x`, `test "x" do`, `it "x" do`.
        def test_case?(node)
          case node.type
          when :def then node.method_name.start_with?("test_") && !node.arguments?
          when :block, :numblock, :itblock then receiverless_call?(node.send_node, %i[test it])
          else false
          end
        end

        def setup_hook?(node)
          case node.type
          when :def then SETUP_METHODS.include?(node.method_name)
          when :block, :numblock, :itblock then receiverless_call?(node.send_node, SETUP_BLOCKS)
          else false
          end
        end

        def assertion?(send_node)
          name = send_node.method_name.to_s
          return true if MOCK_EXPECTATIONS.include?(send_node.method_name) && send_node.receiver
          return true if name.start_with?("must_", "wont_")

          send_node.receiver.nil? && (name.start_with?("assert", "refute") || name == "flunk")
        end

        def assertions(node)
          node.each_descendant(:send, :csend).select { |send_node| assertion?(send_node) }
        end

        def receiverless_call?(send_node, names)
          send_node.receiver.nil? && names.include?(send_node.method_name)
        end
      end
    end
  end
end
