require "httparty"   # from the layer
require "nokogiri"   # from the layer (native gem)
require "aws-sdk-s3" # from the Lambda Ruby runtime

def hello(event:, context:)
  {
    httparty: HTTParty::VERSION,
    nokogiri: Nokogiri::VERSION,
    aws_sdk_s3: Aws::S3::GEM_VERSION,
    ruby: RUBY_VERSION,
    arch: RbConfig::CONFIG["host_cpu"]
  }
end
