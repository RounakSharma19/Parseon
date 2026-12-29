import { describe, expect, it } from "vitest";
import type { ParsedDocument } from "../types/document.js";
import { TokenAwareChunker, type TokenCounter } from "./token-aware-chunker.js";

const whitespaceTokenizer: TokenCounter = {
  countTokens: (text) => text.trim() ? text.trim().split(/\s+/u).length : 0
};

const document: ParsedDocument = {
  id: "doc-1",
  content: "one two three four five six seven eight nine ten",
  metadata: { sourceType: "test" }
};

describe("TokenAwareChunker", () => {
  it("keeps every chunk within the configured token limit", () => {
    const chunks = new TokenAwareChunker({
      tokenizer: whitespaceTokenizer, maxTokens: 4, overlapTokens: 1
    }).chunk(document);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => whitespaceTokenizer.countTokens(chunk.content) <= 4)).toBe(true);
    expect(chunks[0]?.metadata.chunking).toMatchObject({
      strategy: "token-aware", tokenCount: 4, maxTokens: 4, overlapTokens: 1
    });
  });

  it("preserves source metadata and deterministic chunk identifiers", () => {
    const chunker = new TokenAwareChunker({ tokenizer: whitespaceTokenizer, maxTokens: 3, overlapTokens: 0 });
    const first = chunker.chunk(document);
    const second = chunker.chunk(document);

    expect(first.map((chunk) => chunk.id)).toEqual(second.map((chunk) => chunk.id));
    expect(first[0]?.metadata.sourceType).toBe("test");
    expect(first[0]?.documentId).toBe("doc-1");
  });

  it("does not split surrogate pairs", () => {
    const unicodeDocument = { ...document, content: "alpha 😀 beta 🚀 gamma" };
    const chunks = new TokenAwareChunker({
      tokenizer: whitespaceTokenizer, maxTokens: 2, overlapTokens: 0
    }).chunk(unicodeDocument);

    expect(chunks.map((chunk) => chunk.content).join(" ")).toContain("😀");
    expect(chunks.map((chunk) => chunk.content).join(" ")).toContain("🚀");
    expect(chunks.every((chunk) => !/[\uD800-\uDBFF]$/u.test(chunk.content))).toBe(true);
  });

  it("returns no chunks for empty content", () => {
    expect(new TokenAwareChunker({ tokenizer: whitespaceTokenizer }).chunk({
      ...document, content: "   "
    })).toEqual([]);
  });

  it("rejects invalid limits and tokenizer counts", () => {
    expect(() => new TokenAwareChunker({ tokenizer: whitespaceTokenizer, maxTokens: 0 })).toThrow(RangeError);
    expect(() => new TokenAwareChunker({
      tokenizer: whitespaceTokenizer, maxTokens: 10, overlapTokens: 10
    })).toThrow(RangeError);
    expect(() => new TokenAwareChunker({
      tokenizer: { countTokens: () => -1 }
    }).chunk(document)).toThrow(TypeError);
  });

  it("uses configured separator priorities when a natural boundary fits", () => {
    const chunks = new TokenAwareChunker({
      tokenizer: whitespaceTokenizer, maxTokens: 4, overlapTokens: 0, separators: ["\n\n", "\n", " ", ""]
    }).chunk({ ...document, content: "one two three\nfour five six" });

    expect(chunks[0]?.content).toBe("one two three");
  });
});
