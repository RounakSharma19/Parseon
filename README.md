# Parseon

**Turn documents into intelligence.**

Parseon is a TypeScript-first, provider-independent document processing toolkit designed for Retrieval-Augmented Generation (RAG) systems.

## Install

```bash
npm install parseon
```

## Quick start

```ts
import { CharacterChunker, DocumentProcessor, PlainTextParser } from "parseon";

const processor = new DocumentProcessor()
  .registerParser(new PlainTextParser());

const document = await processor.parse(
  "Parseon turns source documents into structured content.",
  { source: "intro.txt", mimeType: "text/plain" }
);

const chunks = new CharacterChunker({
  chunkSize: 800,
  overlap: 120
}).chunk(document);

console.log(chunks);
```

## Current capabilities

- Typed document, metadata, parser, and chunk contracts.
- Parser registration and first-match parser selection.
- Built-in in-memory plain-text parser.
- Configurable character-based chunking with overlap.
- Deterministic document and chunk identifiers.
- No runtime dependency on a specific LLM, embedding API, or vector database.

## Development

Requires Node.js 20+.

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Roadmap

- More extraction adapters (PDF, DOCX, HTML).
- Structure-aware and token-aware chunking.
- Stream and batch processing.
- OCR and layout-aware extraction.
- Optional embedding and vector-store adapters.

## Status

Early development (0.1.0). PDF/DOCX extraction, OCR, token-aware chunking, embeddings, and vector-store integrations are not implemented yet.

## License

MIT
