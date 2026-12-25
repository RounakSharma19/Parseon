# Batch processing

Use `BatchDocumentProcessor` when multiple independent inputs need to pass through the same configured parser registry.

```ts
import {
  BatchDocumentProcessor,
  DocumentProcessor,
  HtmlParser,
  PdfParser,
  PlainTextParser
} from "parseon";
import { readFile } from "node:fs/promises";

const processor = new DocumentProcessor()
  .registerParser(new PlainTextParser())
  .registerParser(new HtmlParser())
  .registerParser(new PdfParser());

const batch = new BatchDocumentProcessor(processor, { concurrency: 3 });
const results = await batch.parseMany([
  { input: "A plain text note", document: { source: "note.txt" } },
  {
    input: new Uint8Array(await readFile("./guide.pdf")),
    document: { source: "./guide.pdf", mimeType: "application/pdf" }
  }
]);

for (const result of results) {
  if (result.success) {
    console.log(result.document.id, result.document.content);
  } else {
    console.error("Document failed:", result.error);
  }
}
```

## Behavior

- The default concurrency is **4**. Configure it with a positive integer.
- At most the configured number of parses run concurrently.
- Results are returned in the same order as the input items, even if parsing completes out of order.
- Each result includes its zero-based input `index`.
- A parser failure is captured in that item's `{ success: false, error }` result. Other items continue.
- An empty input array resolves to an empty result array.
- The batch processor reuses the supplied `DocumentProcessor` and its registered parsers; register parsers before starting the batch.

The batch processor does not split large files, stream file bytes, or impose file-size limits. Apply input-size limits at the application boundary and use streaming APIs for large-file ingestion when available.
