# Chunking

Parseon provides character-based and tokenizer-aware chunking strategies.

## TokenAwareChunker

Use a tokenizer compatible with the target model to enforce a token budget. Parseon defines a small `TokenCounter` interface and does not bundle a model-specific tokenizer, keeping the core independent of embedding and LLM vendors.

```ts
import { TokenAwareChunker } from "parseon";
import type { TokenCounter } from "parseon";

const tokenizer: TokenCounter = {
  countTokens(text) {
    return modelTokenizer.encode(text).length;
  }
};

const chunker = new TokenAwareChunker({ tokenizer, maxTokens: 500, overlapTokens: 50 });
const chunks = chunker.chunk(parsedDocument);
```

The counter must return a non-negative integer. The configured limit is checked against the exact text slice emitted for each chunk. A tokenizer is required: character counts or whitespace estimates are not a safe substitute for a model-specific token count.

The chunker prefers paragraph, line, sentence, and word boundaries while respecting the token budget. If no suitable boundary is available, it uses a hard split. It avoids splitting UTF-16 surrogate pairs. Chunk metadata includes the strategy, measured token count, configured maximum, and overlap target.

## CharacterChunker

`CharacterChunker` slices content into fixed-size windows. It is predictable and useful when exact window sizing matters, but it can split paragraphs and sentences.

## RecursiveCharacterChunker

`RecursiveCharacterChunker` prefers natural text boundaries in this order:

1. Paragraph breaks (`\\n\\n`)
2. Line breaks (`\\n`)
3. Sentence boundaries (`. `)
4. Word boundaries (spaces)
5. Hard character split as a final fallback

Character chunk sizes are measured in JavaScript UTF-16 code units, not model tokens. Use `TokenAwareChunker` with the target model's tokenizer when token limits matter. Custom separators must end with an empty string fallback.
