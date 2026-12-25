# Parseon

**A TypeScript-first document processing engine for RAG systems.**

Parseon is a modular, framework-independent library that transforms source documents into structured, metadata-rich content suitable for retrieval-augmented generation (RAG) pipelines.

## Project goals
- Support common document formats through modular loaders.
- Preserve document structure, metadata, and source references.
- Provide configurable text normalization and transformation.
- Offer multiple chunking strategies.
- Keep the core independent of embedding providers and vector databases.
- Make extensibility, predictable errors, and testability first-class concerns.

## Technology
- TypeScript
- Node.js 22.13+
- ECMAScript Modules (ESM)

## Current capabilities
- Typed document, metadata, parser, and chunk contracts.
- Parser registration and first-match parser selection.
- Bounded-concurrency batch parsing with per-item error isolation.
- Built-in in-memory plain-text parser.
- PDF text extraction powered by Mozilla PDF.js.
- DOCX text extraction powered by Mammoth.
- HTML text extraction powered by parse5.
- Fixed-window character chunking with configurable overlap.
- Recursive boundary-aware chunking that prefers paragraphs, lines, sentences, and words.
- Deterministic document and chunk identifiers.
- No dependency on a specific LLM, embedding API, or vector database.

## Development
Requires Node.js 22.13+.

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Parser examples

```ts
import { DocumentProcessor, HtmlParser, PdfParser, DocxParser } from "parseon";
import { readFile } from "node:fs/promises";

const processor = new DocumentProcessor()
  .registerParser(new HtmlParser())
  .registerParser(new PdfParser())
  .registerParser(new DocxParser());

const htmlDocument = await processor.parse("<h1>Guide</h1><p>HTML content</p>", {
  source: "guide.html",
  mimeType: "text/html"
});
const pdfDocument = await processor.parse(new Uint8Array(await readFile("./handbook.pdf")), {
  source: "./handbook.pdf",
  mimeType: "application/pdf"
});
const docxDocument = await processor.parse(new Uint8Array(await readFile("./handbook.docx")), {
  source: "./handbook.docx",
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
});
```

See [docs/html-parser.md](docs/html-parser.md), [docs/pdf-parser.md](docs/pdf-parser.md), and [docs/docx-parser.md](docs/docx-parser.md) for extraction behavior and limitations.

## Batch processing

```ts
import { BatchDocumentProcessor, DocumentProcessor, PlainTextParser } from "parseon";

const processor = new DocumentProcessor().registerParser(new PlainTextParser());
const batch = new BatchDocumentProcessor(processor, { concurrency: 4 });
const results = await batch.parseMany([
  { input: "First document", document: { source: "first.txt" } },
  { input: "Second document", document: { source: "second.txt" } }
]);

for (const result of results) {
  if (result.success) console.log(result.document);
  else console.error(result.index, result.error);
}
```

See [docs/batch-processing.md](docs/batch-processing.md) for concurrency and failure semantics.

## Chunking example

```ts
import { RecursiveCharacterChunker } from "parseon";
const chunker = new RecursiveCharacterChunker({ chunkSize: 1000, overlap: 150 });
const chunks = chunker.chunk(htmlDocument);
```

Chunk sizes are measured in JavaScript UTF-16 code units, not model tokens. See [docs/chunking.md](docs/chunking.md).

## Roadmap
- OCR and layout-aware PDF extraction.
- Token-aware chunking and structure-preserving extraction.
- Stream processing.
- Optional embedding and vector-store adapters.

## Status
Early development (0.1.0). PDF extraction currently handles selectable text only. DOCX extraction returns semantic text and does not preserve visual layout. HTML extraction does not execute scripts, render CSS, or fetch external resources. OCR, token-aware chunking, streaming, embeddings, and vector-store integrations are not implemented yet.

## License
MIT
