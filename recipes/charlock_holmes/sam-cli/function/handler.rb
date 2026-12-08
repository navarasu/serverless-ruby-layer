require "charlock_holmes"

def hello(event:, context:)
  { charlock_holmes: CharlockHolmes::VERSION, detected: CharlockHolmes::EncodingDetector.detect("h\u00e9llo")[:encoding] }
end
