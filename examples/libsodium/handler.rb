require "rbnacl"

def hello(event:, context:)
  key = RbNaCl::Random.random_bytes(RbNaCl::SecretBox.key_bytes)
  box = RbNaCl::SimpleBox.from_secret_key(key)
  { rbnacl: RbNaCl::VERSION, roundtrip: box.decrypt(box.encrypt("secret message")) }
end
