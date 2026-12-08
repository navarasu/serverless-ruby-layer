require "rbnacl"

def hello(event:, context:)
  { rbnacl: RbNaCl::VERSION, roundtrip: (box = RbNaCl::SimpleBox.from_secret_key(RbNaCl::Random.random_bytes(32))).decrypt(box.encrypt("secret")) }
end
