# Processing pipeline

The first runtime pipeline is intentionally small and dependency-free.

## Parser registration

Create a `DocumentProcessor`, register one or more implementations of `DocumentParser`, and pass an input to `parse`. Parsers are checked in registration order; the first parser whose `supports` method returns true handles the input.

```ts
import { DocumentProcessor, PlainTextParser } from "parseon";

const processor = new DocumentProcessor()
  .registerParser(new PlainTextParser());

const document = await processor.parse("A document body", {
  source: "notes.txt",
  mimeType: "text/plain"
});
```

## Chunking

`CharacterChunker` splits normalized document content into deterministic chunks. Configure a maximum character count and overlap. Character chunking is a baseline strategy; token-aware and structure-aware strategies can be added independently.

```ts
import { CharacterChunker } from "parseon";

const chunks = new CharacterChunker({
  chunkSize: 800,
  overlap: 120
}).chunk(document);
```

## Metadata precedence

Parser metadata is retained. Metadata explicitly supplied in the `DocumentInput` takes precedence when keys collide.

## Current limitations

- The built-in parser handles strings only.
- Character counts are not token counts.
- Chunk boundaries currently follow fixed windows, not paragraphs or semantic structure.
- File-system, PDF, DOCX, OCR, embedding, and vector-store adapters are not included.
