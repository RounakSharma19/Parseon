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
- Built-in in-memory plain-text parser.
- PDF text extraction powered by Mozilla PDF.js.
- DOCX text extraction powered by Mammoth.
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

## PDF extraction
```ts
import { DocumentProcessor, PdfParser } from "parseon";
import { readFile } from "node:fs/promises";
const processor = new DocumentProcessor().registerParser(new PdfParser());
const document = await processor.parse(new Uint8Array(await readFile("./handbook.pdf")), {
  source: "./handbook.pdf", mimeType: "application/pdf"
});
```
The PDF adapter extracts selectable text in page order. Scanned/image-only PDFs require OCR. See [docs/pdf-parser.md](docs/pdf-parser.md).

## DOCX extraction
```ts
import { DocumentProcessor, DocxParser } from "parseon";
import { readFile } from "node:fs/promises";
const processor = new DocumentProcessor().registerParser(new DocxParser());
const document = await processor.parse(new Uint8Array(await readFile("./handbook.docx")), {
  source: "./handbook.docx",
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
});
```
See [docs/docx-parser.md](docs/docx-parser.md) for input types and extraction limitations.

## Chunking example
```ts
import { RecursiveCharacterChunker } from "parseon";
const chunker = new RecursiveCharacterChunker({ chunkSize: 1000, overlap: 150 });
const chunks = chunker.chunk(document);
```
Chunk sizes are measured in JavaScript UTF-16 code units, not model tokens. See [docs/chunking.md](docs/chunking.md).

## Roadmap
- HTML extraction adapter.
- OCR and layout-aware PDF extraction.
- Token-aware chunking and structure-preserving extraction.
- Stream and batch processing.
- Optional embedding and vector-store adapters.

## Status
Early development (0.1.0). PDF extraction currently handles selectable text only. DOCX extraction returns semantic text and does not preserve visual layout. OCR, HTML extraction, token-aware chunking, embeddings, and vector-store integrations are not implemented yet.

## License
MIT
