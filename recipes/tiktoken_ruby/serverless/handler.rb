require "tiktoken_ruby"

def hello(event:, context:)
  { tiktoken_ruby: Tiktoken::VERSION, tokens: Tiktoken.encoding_for_model("gpt-4o").encode("Ruby on Lambda").length }
end
