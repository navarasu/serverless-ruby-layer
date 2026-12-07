require "mysql2"

def hello(event:, context:)
  { mysql2: Mysql2::VERSION, client: Mysql2::Client.info[:version] }
end
