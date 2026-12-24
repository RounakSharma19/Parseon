# Parseon architecture

## Design direction

Parseon is intended to be a modular document-processing layer for RAG applications. It should not own the application's LLM, embedding model, or vector database choices.

## Proposed pipeline

1. **Input** — accept files, buffers, streams, URLs, or caller-provided content through explicit adapters.
2. **Extraction** — convert supported formats into normalized text and structured metadata.
3. **Normalization** — clean and standardize extracted content without destroying source context.
4. **Chunking** — split content using configurable strategies while retaining document and chunk relationships.
5. **Output** — expose typed documents and chunks for embedding and indexing by the host RAG application.

## Architectural boundaries

- Core contracts must not depend on a specific parser library.
- Format support should be implemented through adapters.
- Embedding and vector-store integrations should be optional packages or adapters.
- Long-running and memory-intensive operations should eventually support streaming where practical.
- Errors should identify the processing stage and retain the original cause.

## Open design decisions

- Supported input sources and parser formats.
- Parser implementation choices and optional dependencies.
- Chunking strategies and token-counting abstraction.
- OCR integration and layout/table preservation.
- Streaming API and resource limits.
- Plugin registration and error model.

These decisions remain open; the initial TypeScript foundation deliberately does not choose providers or parser dependencies.
