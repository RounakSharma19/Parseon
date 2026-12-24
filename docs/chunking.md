# Chunking

Parseon currently includes two chunking strategies.

## CharacterChunker

`CharacterChunker` slices content into fixed-size windows. It is predictable and useful when exact window sizing matters, but it can split paragraphs and sentences.

## RecursiveCharacterChunker

`RecursiveCharacterChunker` prefers natural text boundaries in this order:

1. Paragraph breaks (`\\n\\n`)
2. Line breaks (`\\n`)
3. Sentence boundaries (`. `)
4. Word boundaries (spaces)
5. Hard character split as a final fallback

```ts
import { RecursiveCharacterChunker } from "parseon";

const chunker = new RecursiveCharacterChunker({
  chunkSize: 1000,
  overlap: 150
});

const chunks = chunker.chunk(parsedDocument);
```

The maximum size and overlap are measured in JavaScript UTF-16 code units, not model tokens. The splitter avoids splitting a surrogate pair, but it is not a tokenizer and does not guarantee token limits. Metadata is copied to each generated chunk.

Custom separators can be supplied in priority order. The list must end with an empty string (`""`) to guarantee a hard-split fallback.
