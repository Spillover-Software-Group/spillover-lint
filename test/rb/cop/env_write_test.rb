require "test_helper"

class EnvWriteTest < CopTest
  cop RuboCop::Cop::Spillover::EnvWrite

  def test_flags_an_index_write_in_a_test
    assert_equal [2], offense_lines(<<~RUBY)
      test "charges" do
        ENV["STRIPE_KEY"] = "sk_test"
      end
    RUBY
  end

  def test_flags_or_assign_in_setup
    assert_equal [2], offense_lines(<<~RUBY)
      setup do
        ::ENV["FEATURE"] ||= "on"
      end
    RUBY
  end

  def test_flags_the_other_assignment_operators
    assert_equal [2, 3], offense_lines(<<~RUBY)
      test "appends" do
        ENV["PATH"] += ":/opt/bin"
        ENV["FEATURE"] &&= "off"
      end
    RUBY
  end

  def test_flags_the_methods_that_write_or_remove_keys
    assert_equal [2, 3, 4, 5, 6, 7], offense_lines(<<~RUBY)
      def test_reads_flags
        ENV.store("A", "1")
        ENV.update("B" => "2")
        ENV.merge!("C" => "3")
        ENV.replace({})
        ENV.delete("D")
        ENV.clear
      end
    RUBY
  end

  def test_flags_a_write_in_a_test_class_body
    assert_equal [2], offense_lines(<<~RUBY)
      class ChargeTest < ActiveSupport::TestCase
        ENV["STRIPE_KEY"] = "sk_test"
      end
    RUBY
  end

  def test_message_says_what_to_do_instead
    assert_match "stub the read", offenses("setup { ENV['A'] = '1' }").first.message
  end

  def test_allows_a_top_level_write_that_runs_once_when_the_file_loads
    assert_clean 'ENV["RAILS_ENV"] ||= "test"'
  end

  def test_allows_reads
    assert_clean 'test("reads") { ENV.fetch("A", nil) }'
  end

  def test_allows_a_stubbed_read
    assert_clean 'test("stubs") { ENV.stubs(:fetch).with("FEATURE").returns("on") }'
  end
end
