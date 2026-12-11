require "test_helper"

class LoggerExpectationTest < CopTest
  cop RuboCop::Cop::Spillover::LoggerExpectation

  def test_flags_an_expectation_on_the_rails_logger
    assert_equal [1], offense_lines("Rails.logger.expects(:error).with(regexp_matches(/failed/))")
  end

  def test_flags_an_expectation_on_a_logger_method
    assert_equal [1], offense_lines("logger.expects(:info)")
  end

  def test_flags_an_expectation_on_a_logger_variable
    assert_equal [1, 2], offense_lines(<<~RUBY)
      @logger.expects(:warn)
      fake_logger.expects(:warn)
    RUBY
  end

  def test_message_says_what_to_do_instead
    assert_match "assert on an outcome", offenses("logger.expects(:info)").first.message
  end

  def test_allows_a_stub_that_silences_the_logger
    assert_clean "Rails.logger.stubs(:info)"
  end

  def test_allows_an_expectation_on_another_object
    assert_clean "gateway.expects(:charge).returns(true)"
  end
end
