require "test_helper"

class AssertNothingRaisedTest < CopTest
  cop RuboCop::Cop::Spillover::AssertNothingRaised

  def test_flags_assert_nothing_raised_with_a_block
    assert_equal [2], offense_lines(<<~RUBY)
      test "delivers" do
        assert_nothing_raised { report.deliver }
      end
    RUBY
  end

  def test_message_says_what_to_do_instead
    assert_match "assert on its result", offenses("assert_nothing_raised { run }").first.message
  end

  def test_allows_assert_raises
    assert_clean "assert_raises(ArgumentError) { run }"
  end

  def test_allows_a_method_of_the_same_name_on_another_object
    assert_clean "matcher.assert_nothing_raised"
  end
end
