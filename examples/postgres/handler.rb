require "pg"
require "sequel"
require "pgvector"

def hello(event:, context:)
  {
    pg: PG::VERSION,
    libpq: PG.library_version,
    sequel: Sequel.version,
    pgvector: Pgvector.encode([1, 2, 3])
  }
end
