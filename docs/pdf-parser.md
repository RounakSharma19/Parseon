# PDF extraction

Parseon provides an optional PDF parser powered by Mozilla's PDF.js project.

```ts
import { DocumentProcessor, PdfParser } from "parseon";

const processor = new DocumentProcessor().registerParser(new PdfParser());
const bytes = new Uint8Array(await readFile("./handbook.pdf"));

const document = await processor.parse(bytes, {
  source: "./handbook.pdf",
  mimeType: "application/pdf"
});
```

The parser accepts a `Uint8Array` (including Node.js `Buffer`) or an `ArrayBuffer`. It extracts selectable text in page order, separates pages with a blank line, and adds `pageCount` plus an available PDF title to metadata.

**Limitations:** this first adapter extracts the text layer only. Image-only/scanned PDFs need an OCR adapter, and complex multi-column layouts may not retain their visual reading order. Password-protected or malformed files return a Parseon document error. PDF.js requires Node.js 22.13 or newer; see [PDF.js on npm](https://www.npmjs.com/package/pdfjs-dist).
