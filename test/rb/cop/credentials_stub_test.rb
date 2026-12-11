require "test_helper"

class CredentialsStubTest < CopTest
  cop RuboCop::Cop::Spillover::CredentialsStub

  def test_flags_stubbing_credentials_on_the_application
    assert_equal [1, 2], offense_lines(<<~RUBY)
      Rails.application.stubs(:credentials).returns(stripe: { key: "sk_test" })
      ::Rails.application.expects(:secrets).returns({})
    RUBY
  end

  def test_flags_a_minitest_stub_of_credentials
    assert_equal [1], offense_lines("Rails.application.stub(:credentials, fake) { run }")
  end

  def test_flags_a_stub_on_something_read_through_credentials
    assert_equal [1, 2], offense_lines(<<~RUBY)
      Rails.application.credentials.stubs(:dig).with(:stripe, :key).returns("sk_test")
      Rails.application.credentials.stripe[:webhook].stubs(:to_s).returns("whsec")
    RUBY
  end

  def test_message_says_what_to_do_instead
    message = offenses("Rails.application.stubs(:credentials)").first.message
    assert_match "pass the value to the code under test", message
  end

  def test_allows_a_stub_of_another_application_method
    assert_clean "Rails.application.stubs(:config).returns(config)"
  end

  def test_allows_a_stub_of_a_model_method_named_credentials
    assert_clean "integration.stubs(:credentials).returns(token: 'abc')"
  end

  def test_allows_reading_credentials
    assert_clean "key = Rails.application.credentials.dig(:stripe, :key)"
  end
end
