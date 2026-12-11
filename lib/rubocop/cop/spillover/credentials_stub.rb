module RuboCop
  module Cop
    module Spillover
      # Flags a stub or mock expectation on the app's credentials or secrets:
      # `Rails.application.stubs(:credentials)`, and `stubs`, `expects` or `stub` on anything read
      # through `Rails.application.credentials` or `Rails.application.secrets`.
      #
      # @example
      #   # bad
      #   Rails.application.stubs(:credentials).returns(stripe: { key: "sk_test" })
      #   Rails.application.credentials.stubs(:dig).with(:stripe, :key).returns("sk_test")
      #
      #   # good
      #   PaymentGateway.new(api_key: "sk_test").charge(order)
      class CredentialsStub < Base
        MSG = "Do not stub credentials in a test: pass the value to the code under test, or give " \
              "it a value in the test environment's own credentials."
        RESTRICT_ON_SEND = %i[stubs expects stub].freeze

        def_node_matcher :application?, "(send (const {nil? cbase} :Rails) :application)"
        def_node_matcher :credentials?, "(send #application? {:credentials :secrets})"
        def_node_matcher :stubs_credentials?, "(send #application? _ (sym {:credentials :secrets}) ...)"

        def on_send(node)
          add_offense(node) if stubs_credentials?(node) || read_through_credentials?(node.receiver)
        end

        private

        # Walks the receiver chain: `Rails.application.credentials.stripe[:key]` and so on.
        def read_through_credentials?(node)
          while node&.send_type?
            return true if credentials?(node)

            node = node.receiver
          end
          false
        end
      end
    end
  end
end
