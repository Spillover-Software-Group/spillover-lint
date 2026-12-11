require "minitest/test_task"

Minitest::TestTask.create(:test) do |task|
  task.libs = %w[lib test/rb]
  task.test_globs = ["test/rb/**/*_test.rb"]
end

task default: :test
