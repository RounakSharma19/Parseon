import { describe, expect, it } from "vitest";
import { CharacterChunker } from "./character-chunker.js";
import type { ParsedDocument } from "../types/document.js";

const document: ParsedDocument = {
  id: "doc-1",
  content: "abcdefghij",
  metadata: { category: "guide" }
};

describe("CharacterChunker", () => {
  it("creates deterministic chunks with configured overlap", () => {
    const chunks = new CharacterChunker({ chunkSize: 4, overlap: 1 }).chunk(document);
    expect(chunks.map((chunk) => chunk.content)).toEqual(["abcd", "defg", "ghij"]);
    expect(chunks.map((chunk) => chunk.id)).toEqual([
      "doc-1:chunk:0", "doc-1:chunk:1", "doc-1:chunk:2"
    ]);
  });

  it("copies document metadata to each chunk", () => {
    const [chunk] = new CharacterChunker({ chunkSize: 5, overlap: 0 }).chunk(document);
    expect(chunk?.metadata).toEqual({ category: "guide" });
  });

  it("validates chunk size and overlap", () => {
    expect(() => new CharacterChunker({ chunkSize: 0 })).toThrow(RangeError);
    expect(() => new CharacterChunker({ chunkSize: 5, overlap: 5 })).toThrow(RangeError);
  });
});
