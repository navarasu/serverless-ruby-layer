require "anthropic"
require "openai"
require "tiktoken_ruby"

def hello(event:, context:)
  {
    anthropic: Anthropic::VERSION,
    ruby_openai: OpenAI::VERSION,
    tokens: Tiktoken.encoding_for_model("gpt-4o").encode("Ruby on Lambda").length
  }
end
