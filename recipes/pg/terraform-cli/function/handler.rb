require "pg"

def hello(event:, context:)
  { pg: PG::VERSION, libpq: PG.library_version }
end
