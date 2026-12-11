require "test_helper"

class AssertResponseAloneTest < CopTest
  cop RuboCop::Cop::Spillover::AssertResponseAlone

  def test_flags_a_test_block_whose_only_assertion_is_success
    assert_equal [3], offense_lines(<<~RUBY)
      test "shows the menu" do
        get menu_path
        assert_response :success
      end
    RUBY
  end

  def test_flags_a_test_method_whose_only_assertion_is_ok
    assert_equal [3], offense_lines(<<~RUBY)
      def test_shows_the_menu
        get menu_path
        assert_response :ok
      end
    RUBY
  end

  def test_flags_a_spec_whose_only_assertion_is_status_200
    assert_equal [3], offense_lines(<<~RUBY)
      it "shows the menu" do
        get menu_path
        assert_response 200
      end
    RUBY
  end

  def test_message_says_what_to_do_instead
    message = offenses("test('x') { assert_response :success }").first.message
    assert_match "also assert on the response body", message
  end

  def test_allows_success_with_another_assertion
    assert_clean <<~RUBY
      test "shows the menu" do
        get menu_path
        assert_response :success
        assert_select "h2", "Starters"
      end
    RUBY
  end

  def test_counts_a_mocha_expectation_as_an_assertion
    assert_clean <<~RUBY
      test "notifies the kitchen" do
        Kitchen.expects(:notify).once
        post orders_path
        assert_response :success
      end
    RUBY
  end

  def test_counts_a_spec_matcher_as_an_assertion
    assert_clean <<~RUBY
      it "lists starters" do
        get menu_path
        assert_response :success
        _(response.body).must_include "Starters"
      end
    RUBY
  end

  def test_allows_a_response_other_than_success
    assert_clean <<~RUBY
      test "hides the menu" do
        get menu_path
        assert_response :forbidden
      end
    RUBY
  end

  def test_ignores_a_helper_method_that_is_not_a_test
    assert_clean <<~RUBY
      def sign_in_and_load_menu
        get menu_path
        assert_response :success
      end
    RUBY
  end
end
