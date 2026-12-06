require "faraday"
require "jwt"
require "oj"

def hello(event:, context:)
  token = JWT.encode({ sub: "user-1" }, "secret", "HS256")
  {
    faraday: Faraday::VERSION,
    jwt: JWT.decode(token, "secret", true, algorithm: "HS256").first,
    oj: Oj.dump({ fast: "json" }, mode: :compat)
  }
end
