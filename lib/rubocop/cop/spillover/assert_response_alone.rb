module RuboCop
  module Cop
    module Spillover
      # Flags a test whose only assertion is that the response succeeded. Assertions are counted
      # the way `Minitest/NoAssertions` counts them (`assert*`, `refute*`, `flunk`, `must_*`,
      # `wont_*`), and a mock expectation (`expects`, `expect`) counts as one.
      #
      # @example
      #   # bad
      #   test "shows the menu" do
      #     get menu_path
      #     assert_response :success
      #   end
      #
      #   # good
      #   test "shows the menu" do
      #     get menu_path
      #     assert_response :success
      #     assert_select "h2", "Starters"
      #   end
      class AssertResponseAlone < Base
        include TestCode

        MSG = "A successful response alone shows only that nothing crashed: also assert on the " \
              "response body, a saved record or another outcome."

        def_node_matcher :success_response?, "(send nil? :assert_response {(sym {:success :ok}) (int 200)} ...)"

        def on_def(node)
          check(node) if test_case?(node)
        end

        def on_block(node)
          check(node) if test_case?(node)
        end
        alias on_numblock on_block
        alias on_itblock on_block

        private

        def check(test)
          found = assertions(test)
          return if found.empty? || !found.all? { |assertion| success_response?(assertion) }

          found.each { |assertion| add_offense(assertion) }
        end
      end
    end
  end
end
