require "nokogiri"

def hello(event:, context:)
  { nokogiri: Nokogiri::VERSION, title: Nokogiri::HTML("<h1>Ruby on Lambda</h1>").at("h1").text }
end
