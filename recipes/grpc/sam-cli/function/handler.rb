require "grpc"
require "google/protobuf"

def hello(event:, context:)
  { grpc: GRPC::VERSION, protobuf: Gem.loaded_specs["google-protobuf"].version.to_s }
end
