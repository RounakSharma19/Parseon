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
- Bounded-concurrency batch and async-iterable processing with per-item error isolation.
- Built-in in-memory plain-text parser.
- PDF, DOCX, and HTML text extraction adapters.
- Fixed-window, recursive boundary-aware, and tokenizer-aware chunking.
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

## Stream processing

```ts
for await (const result of batch.parseStream(sourceDocuments())) {
  if (result.success) await store(result.document);
  else console.error(result.index, result.error);
}
```

See docs/batch-processing.md for batch, async iterable, backpressure, and failure semantics.

## Token-aware chunking

```ts
const chunker = new TokenAwareChunker({ tokenizer, maxTokens: 500, overlapTokens: 50 });
const chunks = chunker.chunk(parsedDocument);
```

Provide a token counter compatible with the target model. Parseon does not bundle a model-specific tokenizer. See [docs/chunking.md](docs/chunking.md).

## Roadmap
- OCR and layout-aware PDF extraction.
- Structure-preserving extraction and chunking.
- Streaming individual file contents.
- Optional embedding and vector-store adapters.

## Status
Early development (0.1.0). PDF extraction currently handles selectable text only. DOCX extraction returns semantic text and does not preserve visual layout. HTML extraction does not execute scripts, render CSS, or fetch external resources. OCR, streaming individual file contents, embeddings, and vector-store integrations are not implemented yet.

## License
MIT
