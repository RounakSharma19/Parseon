import { describe, expect, it } from "vitest";
import { RecursiveCharacterChunker } from "./recursive-character-chunker.js";
import type { ParsedDocument } from "../types/document.js";

const createDocument = (content: string): ParsedDocument => ({
  id: "doc-recursive",
  content,
  metadata: { sourceType: "manual" }
});

describe("RecursiveCharacterChunker", () => {
  it("prefers paragraph boundaries when possible", () => {
    const chunks = new RecursiveCharacterChunker({
      chunkSize: 24,
      overlap: 0
    }).chunk(createDocument("First paragraph.\n\nSecond paragraph.\n\nThird paragraph."));

    expect(chunks.map((chunk) => chunk.content)).toEqual([
      "First paragraph.",
      "Second paragraph.",
      "Third paragraph."
    ]);
  });

  it("falls back to sentence and word boundaries", () => {
    const chunks = new RecursiveCharacterChunker({
      chunkSize: 22,
      overlap: 0
    }).chunk(createDocument("Alpha sentence. Beta sentence. Gamma sentence."));

    expect(chunks.every((chunk) => chunk.content.length <= 22)).toBe(true);
    expect(chunks.map((chunk) => chunk.content).join(" ")).toContain("Alpha sentence.");
    expect(chunks.map((chunk) => chunk.content).join(" ")).toContain("Gamma sentence.");
  });

  it("keeps configured overlap between adjacent chunks", () => {
    const chunks = new RecursiveCharacterChunker({
      chunkSize: 12,
      overlap: 3,
      separators: [""]
    }).chunk(createDocument("abcdefghijklmnopqrstuvwxyz"));

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]?.content.slice(-3)).toBe(chunks[1]?.content.slice(0, 3));
  });

  it("preserves document identifiers and metadata", () => {
    const [chunk] = new RecursiveCharacterChunker({ chunkSize: 10, overlap: 0 })
      .chunk(createDocument("A short document."));
    expect(chunk?.documentId).toBe("doc-recursive");
    expect(chunk?.id).toBe("doc-recursive:chunk:0");
    expect(chunk?.metadata).toEqual({ sourceType: "manual" });
  });

  it("returns no chunks for whitespace-only content", () => {
    expect(new RecursiveCharacterChunker().chunk(createDocument("   \n  "))).toEqual([]);
  });

  it("validates options", () => {
    expect(() => new RecursiveCharacterChunker({ chunkSize: 0 })).toThrow(RangeError);
    expect(() => new RecursiveCharacterChunker({ chunkSize: 5, overlap: 5 })).toThrow(RangeError);
    expect(() => new RecursiveCharacterChunker({ separators: [" "] })).toThrow(RangeError);
  });

  it("does not split a surrogate pair", () => {
    const chunks = new RecursiveCharacterChunker({
      chunkSize: 4,
      overlap: 0,
      separators: [""]
    }).chunk(createDocument("abc😀def"));

    expect(chunks.map((chunk) => chunk.content).join("")).toBe("abc😀def");
    expect(chunks.every((chunk) => !/[\uD800-\uDBFF]$/.test(chunk.content))).toBe(true);
  });
});
