require "oj"

def hello(event:, context:)
  { oj: Oj::VERSION, json: Oj.dump({ fast: true }, mode: :compat) }
end
