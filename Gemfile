source "https://rubygems.org"

gemspec

gem "minitest"
gem "rake"

# The suite runs on the oldest and the newest RuboCop the apps pin. This lock holds the newest;
# the README's Ruby section shows how to run it on the oldest.
gem "rubocop", "1.90.0"
# The oldest rubocop-ast an app pairs with that RuboCop, so a newer node helper cannot slip in.
gem "rubocop-ast", "1.49.1"
