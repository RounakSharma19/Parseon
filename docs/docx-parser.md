# DOCX extraction

Parseon includes a DOCX adapter powered by [Mammoth](https://www.npmjs.com/package/mammoth).

```ts
import { readFile } from "node:fs/promises";
import { DocumentProcessor, DocxParser } from "parseon";

const processor = new DocumentProcessor().registerParser(new DocxParser());
const document = await processor.parse(new Uint8Array(await readFile("./handbook.docx")), {
  source: "./handbook.docx",
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
});
```

The parser accepts a `Uint8Array` (including Node.js `Buffer`) or an `ArrayBuffer`. It extracts paragraph text in document order, normalizes line endings, preserves caller metadata, and includes Mammoth warnings in `metadata.extractionWarnings` when present.

**Limitations:** Mammoth focuses on semantic text rather than reproducing Word layout. Images, visual styling, and exact table layout are not retained in normalized text. Image-only documents require OCR. Mammoth does not sanitize source documents; Parseon uses its raw-text extraction API and does not render generated HTML. Applications should still enforce upload size limits and process untrusted files in an appropriately isolated environment.
