require "bcrypt"

def hello(event:, context:)
  { bcrypt: Gem.loaded_specs["bcrypt"].version.to_s, matches: BCrypt::Password.create("secret") == "secret" }
end
