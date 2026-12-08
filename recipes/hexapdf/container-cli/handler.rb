require "hexapdf"
require "stringio"

def hello(event:, context:)
  { hexapdf: HexaPDF::VERSION, pdf_bytes: (doc = HexaPDF::Document.new; doc.pages.add.canvas.font("Helvetica", size: 12).text("Ruby on Lambda", at: [20, 20]); doc.write(io = StringIO.new); io.size) }
end
