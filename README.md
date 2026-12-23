# Parseon

**Turn documents into intelligence.**

Parseon is a TypeScript-first document processing toolkit designed to provide the ingestion and transformation layer for Retrieval-Augmented Generation (RAG) systems.

> Early foundation: parser integrations, chunking strategies, OCR, embeddings, and storage adapters are not implemented yet. Their interfaces will be designed as the architecture is finalized.

## Goals

- Normalize content from different document formats into a consistent representation.
- Preserve source information and useful metadata.
- Support configurable chunking for downstream retrieval.
- Keep parsing, transformation, chunking, and provider integrations modular.
- Remain usable independently of any specific vector database or LLM provider.

## Development

- Node.js 20+
- TypeScript
- pnpm or npm

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Current status

The initial release establishes the package configuration and core document contracts. No parser or external AI/provider dependency is included yet.

## License

MIT
