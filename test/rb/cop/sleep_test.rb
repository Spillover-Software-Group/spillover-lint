require "test_helper"

class SleepTest < CopTest
  cop RuboCop::Cop::Spillover::Sleep

  def test_flags_a_bare_sleep_in_a_test
    assert_equal [2], offense_lines(<<~RUBY)
      test "retries" do
        sleep 1
        assert job.done?
      end
    RUBY
  end

  def test_flags_kernel_sleep
    assert_equal [1, 2], offense_lines(<<~RUBY)
      Kernel.sleep(0.1)
      ::Kernel.sleep(0.1)
    RUBY
  end

  def test_message_says_what_to_do_instead
    assert_match "inject the sleeper or clock", offenses("sleep 1").first.message
  end

  def test_allows_a_stubbed_sleep
    assert_clean "Retrier.any_instance.stubs(:sleep)"
  end

  def test_allows_an_injected_sleeper_that_does_not_wait
    assert_clean "Retrier.new(sleeper: ->(_seconds) {}).call"
  end

  def test_allows_sleep_on_another_receiver
    assert_clean "fake_clock.sleep(5)"
  end

  def test_ignores_application_code
    assert_clean "sleep 1", file: "app/jobs/poll_job.rb"
  end
end
