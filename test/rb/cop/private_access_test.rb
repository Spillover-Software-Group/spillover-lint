require "test_helper"

class PrivateAccessTest < CopTest
  cop RuboCop::Cop::Spillover::PrivateAccess

  def test_flags_send_with_a_symbol
    assert_equal [1], offense_lines("importer.send(:parse_row, row)")
  end

  def test_flags_send_with_a_string
    assert_equal [1], offense_lines('importer.send("parse_row", row)')
  end

  def test_flags_dunder_send
    assert_equal [1], offense_lines("importer.__send__(:parse_row, row)")
  end

  def test_flags_send_through_safe_navigation
    assert_equal [1], offense_lines("importer&.send(:parse_row, row)")
  end

  def test_flags_instance_variable_access
    assert_equal [1, 2, 3], offense_lines(<<~RUBY)
      client.instance_variable_get(:@token)
      client.instance_variable_set(:@token, "abc")
      Cache.remove_instance_variable(:@store)
    RUBY
  end

  def test_message_says_what_to_do_instead
    assert_match "public interface", offenses("a.send(:b)").first.message
  end

  def test_allows_public_send
    assert_clean "importer.public_send(:parse_row, row)"
  end

  def test_allows_send_with_a_computed_name
    assert_clean "importer.send(method_name, row)"
  end
end
