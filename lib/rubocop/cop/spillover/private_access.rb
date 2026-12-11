module RuboCop
  module Cop
    module Spillover
      # Flags tests that reach past an object's public interface: `send` or `__send__` with a
      # literal method name, and reading, writing or removing instance variables. `public_send`
      # and `send` with a computed name are left alone.
      #
      # @example
      #   # bad
      #   importer.send(:parse_row, row)
      #   client.instance_variable_set(:@token, "abc")
      #   Cache.remove_instance_variable(:@store)
      #
      #   # good
      #   importer.import(file)
      #   assert_equal 3, Product.count
      class PrivateAccess < Base
        MSG = "Test through the public interface: call public methods and assert on what they " \
              "return or change, not on private methods or instance variables."
        SENDS = %i[send __send__].freeze
        IVAR_ACCESS = %i[instance_variable_get instance_variable_set remove_instance_variable].freeze
        RESTRICT_ON_SEND = (SENDS + IVAR_ACCESS).freeze
        LITERALS = %i[sym str].freeze

        def on_send(node)
          return if SENDS.include?(node.method_name) && !LITERALS.include?(node.first_argument&.type)

          add_offense(node.loc.selector)
        end
        alias on_csend on_send
      end
    end
  end
end
