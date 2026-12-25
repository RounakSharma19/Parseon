# HTML extraction

Parseon includes an HTML adapter powered by [parse5](https://www.npmjs.com/package/parse5), a WHATWG HTML-compliant parser.

```ts
import { DocumentProcessor, HtmlParser } from "parseon";

const processor = new DocumentProcessor().registerParser(new HtmlParser());
const document = await processor.parse(htmlString, {
  source: "https://example.com/guide",
  mimeType: "text/html"
});
```

The parser accepts HTML strings and supports fragments or recoverable malformed markup. It extracts readable text, keeps block-level boundaries for downstream chunking, decodes HTML entities, includes image alt text, and excludes script, style, template, noscript, and SVG contents. Available title, description, language, and heading text are added to metadata.

**Limitations:** this is text extraction, not a browser renderer. CSS visibility, JavaScript-generated content, layout, computed reading order, embedded frames, and external resources are not evaluated. HTML is parsed locally; Parseon does not fetch URLs. When accepting untrusted HTML, enforce input-size limits. Extracted text and metadata should still be treated as untrusted input by downstream systems.
