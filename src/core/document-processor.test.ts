import { describe, expect, it } from "vitest";
import { DocumentProcessor } from "./document-processor.js";
import { DuplicateParserError, NoParserFoundError } from "./errors.js";
import { PlainTextParser } from "../parsers/plain-text-parser.js";

describe("DocumentProcessor", () => {
  it("selects the plain-text parser and normalizes line endings", async () => {
    const processor = new DocumentProcessor().registerParser(new PlainTextParser());
    const result = await processor.parse("  First line\r\nSecond line  ", {
      id: "doc-1",
      source: "notes.txt",
      metadata: { owner: "test" }
    });

    expect(result.id).toBe("doc-1");
    expect(result.content).toBe("First line\nSecond line");
    expect(result.source).toBe("notes.txt");
    expect(result.metadata.owner).toBe("test");
  });

  it("rejects duplicate parser identifiers", () => {
    const processor = new DocumentProcessor().registerParser(new PlainTextParser());
    expect(() => processor.registerParser(new PlainTextParser())).toThrow(DuplicateParserError);
  });

  it("throws when no parser supports an input", async () => {
    const processor = new DocumentProcessor().registerParser(new PlainTextParser());
    await expect(processor.parse(new Uint8Array([1, 2, 3]))).rejects.toThrow(NoParserFoundError);
  });

  it("can unregister a parser", () => {
    const processor = new DocumentProcessor().registerParser(new PlainTextParser());
    expect(processor.unregisterParser("plain-text")).toBe(true);
    expect(processor.getParserIds()).toEqual([]);
    expect(processor.unregisterParser("missing")).toBe(false);
  });
});
