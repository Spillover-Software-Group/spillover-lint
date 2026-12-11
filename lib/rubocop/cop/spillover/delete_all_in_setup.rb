module RuboCop
  module Cop
    module Spillover
      # Flags emptying a whole table inside a setup hook: `destroy_all` or `delete_all` on a constant,
      # or on a constant's `.all` or `.unscoped`, in `setup do`, `def setup`, `def before_setup`,
      # `before do` or `before_all do`. A scoped delete (`account.devices.destroy_all`,
      # `Order.where(...).delete_all`) is left alone. A helper the hook calls is not followed.
      #
      # @example
      #   # bad
      #   setup do
      #     Order.delete_all
      #   end
      #
      #   # good
      #   setup do
      #     @order = Order.create!(total: 10)
      #   end
      class DeleteAllInSetup < Base
        include TestCode

        MSG = "Do not empty a table in setup: let each test's transaction reset the database, and " \
              "make and count only the records the test needs."
        RESTRICT_ON_SEND = %i[destroy_all delete_all].freeze
        HOOKS = %i[def block numblock itblock].freeze

        def_node_matcher :whole_table?, "{const (send const {:all :unscoped})}"

        def on_send(node)
          return unless whole_table?(node.receiver)

          add_offense(node) if node.each_ancestor(*HOOKS).any? { |ancestor| setup_hook?(ancestor) }
        end
        alias on_csend on_send
      end
    end
  end
end
