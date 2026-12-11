require "test_helper"

class DeleteAllInSetupTest < CopTest
  cop RuboCop::Cop::Spillover::DeleteAllInSetup

  def test_flags_delete_all_in_a_setup_block
    assert_equal [2], offense_lines(<<~RUBY)
      setup do
        Order.delete_all
      end
    RUBY
  end

  def test_flags_destroy_all_in_a_setup_method
    assert_equal [2], offense_lines(<<~RUBY)
      def setup
        ::Order.destroy_all
      end
    RUBY
  end

  def test_flags_all_and_unscoped_on_a_constant
    assert_equal [2, 3], offense_lines(<<~RUBY)
      setup do
        Order.all.delete_all
        Shop::Order.unscoped.destroy_all
      end
    RUBY
  end

  def test_flags_the_other_setup_hooks
    assert_equal [2, 5, 8], offense_lines(<<~RUBY)
      def before_setup
        Order.delete_all
      end
      before do
        Order.delete_all
      end
      before_all do
        Order.destroy_all
      end
    RUBY
  end

  def test_flags_a_call_nested_inside_setup
    assert_equal [3], offense_lines(<<~RUBY)
      setup do
        if reset_orders?
          Order.delete_all
        end
      end
    RUBY
  end

  def test_allows_a_scoped_delete_in_setup
    assert_clean <<~RUBY
      setup do
        account.devices.destroy_all
        Order.where(open: true).delete_all
        model.delete_all
        delete_all
      end
    RUBY
  end

  def test_message_says_what_to_do_instead
    message = offenses("setup { Order.delete_all }").first.message
    assert_match "make and count only the records the test needs", message
  end

  def test_allows_delete_all_in_a_test_body
    assert_clean <<~RUBY
      test "clears the cart" do
        cart.items.delete_all
        assert_empty cart.reload.items
      end
    RUBY
  end

  def test_allows_delete_all_in_teardown
    assert_clean "teardown { Order.delete_all }"
  end
end
