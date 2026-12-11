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
        Order.where(open: true).destroy_all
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
        [Order, Item].each do |model|
          model.delete_all
        end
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
