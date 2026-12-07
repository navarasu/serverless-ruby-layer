require "bcrypt"

def hello(event:, context:)
  { bcrypt: BCrypt::VERSION, matches: BCrypt::Password.create("secret") == "secret" }
end
