module RuboCop
  module Cop
    module Spillover
      # Flags a migration whose version stamp was written by hand: one ending in `000000` or
      # `120000`, or one that is not a real UTC time (`YYYYMMDDHHMMSS`). Two hand-written stamps
      # collide and break migrations for everyone. A migration copied from an engine
      # (`<stamp>_<name>.<engine>.rb`) is left alone: Rails' copier counts its stamps up one by
      # one, past 59 seconds.
      #
      # @example
      #   # bad
      #   db/migrate/20261211120000_add_slug_to_locations.rb
      #   db/migrate/20261299093015_add_slug_to_locations.rb
      #
      #   # good
      #   db/migrate/20261211093015_add_slug_to_locations.rb
      class MigrationTimestamp < Base
        include RangeHelp

        MSG = "Migration stamp `%<stamp>s` was written by hand or is not a real UTC time: " \
              "generate it (`rails generate migration`, or `date -u +%%Y%%m%%d%%H%%M%%S`)."
        ROUND = %w[000000 120000].freeze
        ENGINE_COPY = /\A\d+_\w+\.\w+\.rb\z/

        def on_new_investigation
          name = File.basename(processed_source.file_path)
          stamp = name[/\A(\d+)_/, 1]
          return if stamp.nil? || name.match?(ENGINE_COPY) || generated?(stamp)

          add_offense(source_range(processed_source.buffer, 1, 0), message: format(MSG, stamp: stamp))
        end

        private

        def generated?(stamp)
          return false unless stamp.match?(/\A\d{14}\z/) && !stamp.end_with?(*ROUND)

          parts = stamp.unpack("a4a2a2a2a2a2").map(&:to_i)
          Time.utc(*parts).strftime("%Y%m%d%H%M%S") == stamp
        rescue ArgumentError
          false
        end
      end
    end
  end
end
