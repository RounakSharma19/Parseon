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
- Node.js 22+
- ECMAScript Modules (ESM)

## Current capabilities

- Typed document, metadata, parser, and chunk contracts.
- Parser registration and first-match parser selection.
- Built-in in-memory plain-text parser.
- Fixed-window character chunking with configurable overlap.
- Recursive boundary-aware chunking that prefers paragraphs, lines, sentences, and words.
- Deterministic document and chunk identifiers.
- No runtime dependency on a specific LLM, embedding API, or vector database.

## Development

Requires Node.js 22+.

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Chunking example

```ts
import { RecursiveCharacterChunker } from "parseon";

const chunker = new RecursiveCharacterChunker({
  chunkSize: 1000,
  overlap: 150
});

const chunks = chunker.chunk(parsedDocument);
```

Chunk sizes are measured in JavaScript UTF-16 code units, not model tokens. See [docs/chunking.md](docs/chunking.md) for details.

## Roadmap

- More extraction adapters (PDF, DOCX, HTML).
- Token-aware chunking and structure-preserving extraction.
- Stream and batch processing.
- OCR and layout-aware extraction.
- Optional embedding and vector-store adapters.

## Status

Early development (0.1.0). The built-in parser currently handles strings only. PDF/DOCX extraction, OCR, token-aware chunking, embeddings, and vector-store integrations are not implemented yet.

## License

MIT
