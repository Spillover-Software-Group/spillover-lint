require "test_helper"

class MigrationTimestampTest < CopTest
  cop RuboCop::Cop::Spillover::MigrationTimestamp

  SOURCE = "class AddSlug < ActiveRecord::Migration[8.1]\nend\n".freeze

  def migration(name, dir: "db/migrate")
    offenses(SOURCE, file: "#{dir}/#{name}")
  end

  def test_flags_a_stamp_ending_at_noon
    assert_equal [1], migration("20261211120000_add_slug.rb").map(&:line)
  end

  def test_flags_a_stamp_ending_at_midnight
    assert_equal 1, migration("20261211000000_add_slug.rb").size
  end

  def test_flags_a_stamp_that_is_not_a_real_time
    %w[20261299093015 20261211250000 20261211096015 20260230093015].each do |stamp|
      assert_equal 1, migration("#{stamp}_add_slug.rb").size, stamp
    end
  end

  def test_flags_a_stamp_of_the_wrong_length
    assert_equal 1, migration("001_add_slug.rb").size
  end

  def test_message_names_the_stamp
    assert_match "`20261211120000`", migration("20261211120000_add_slug.rb").first.message
  end

  def test_message_says_how_to_generate_a_stamp
    assert_match "date -u +%Y%m%d%H%M%S", migration("20261211120000_add_slug.rb").first.message
  end

  def test_flags_a_migration_in_a_second_database_folder
    assert_equal 1, migration("20261211120000_add_slug.rb", dir: "db/queue_migrate").size
  end

  def test_allows_a_generated_stamp
    assert_empty migration("20261211093015_add_slug.rb")
  end

  def test_allows_a_migration_copied_from_an_engine
    assert_empty migration("20210219132060_add_source_to_stock_movements.spree.rb")
  end

  def test_ignores_files_outside_migration_folders
    assert_empty offenses(SOURCE, file: "lib/20261211120000_add_slug.rb")
  end
end
