require "mysql2"
require "bigdecimal" # before trilogy, see Gemfile
require "trilogy"

def hello(event:, context:)
  { mysql2: Mysql2::VERSION, client: Mysql2::Client.info[:version], trilogy: Trilogy::VERSION }
end
