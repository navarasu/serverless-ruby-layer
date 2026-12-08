require "bigdecimal"
require "trilogy"

def hello(event:, context:)
  { trilogy: Trilogy::VERSION }
end
