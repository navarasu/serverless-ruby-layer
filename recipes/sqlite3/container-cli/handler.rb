require "sqlite3"

def hello(event:, context:)
  { sqlite3: SQLite3::VERSION, sqlite: SQLite3::Database.new(":memory:").get_first_value("select sqlite_version()") }
end
