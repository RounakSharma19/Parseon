import { describe, expect, it } from "vitest";
import type { DocumentInput, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { BatchDocumentProcessor } from "./batch-document-processor.js";
import { DocumentProcessor } from "./document-processor.js";
import { InvalidDocumentError } from "./errors.js";

class TestParser implements DocumentParser<string> {
  readonly id = "test";
  supports(input: string): boolean { return typeof input === "string"; }
  async parse(input: string, document: DocumentInput): Promise<ParsedDocument> {
    if (input === "fail") throw new Error("intentional failure");
    await new Promise((resolve) => setTimeout(resolve, input === "slow" ? 20 : 1));
    return {
      id: document.id ?? input, content: input, metadata: { ...(document.metadata ?? {}) },
      ...(document.source ? { source: document.source } : {})
    };
  }
}

function createBatch(concurrency = 2): BatchDocumentProcessor {
  return new BatchDocumentProcessor(new DocumentProcessor().registerParser(new TestParser()), { concurrency });
}

describe("BatchDocumentProcessor", () => {
  it("returns successful documents in input order despite different completion times", async () => {
    const results = await createBatch().parseMany([
      { input: "slow" }, { input: "fast" },
      { input: "third", document: { id: "custom-id", source: "third.txt" } }
    ]);
    expect(results.map((result) => result.index)).toEqual([0, 1, 2]);
    expect(results.every((result) => result.success)).toBe(true);
    if (results[2]?.success) {
      expect(results[2].document.id).toBe("custom-id");
      expect(results[2].document.source).toBe("third.txt");
    }
  });

  it("isolates individual failures and continues processing remaining items", async () => {
    const results = await createBatch().parseMany([{ input: "first" }, { input: "fail" }, { input: "last" }]);
    expect(results[0]?.success).toBe(true);
    expect(results[1]?.success).toBe(false);
    const failedResult = results[1];
    if (failedResult && !failedResult.success) {
      expect(failedResult.error).toMatchObject({ message: "intentional failure" });
    }
    expect(results[2]?.success).toBe(true);
  });

  it("does not exceed the configured concurrency", async () => {
    let active = 0;
    let maximum = 0;
    const parser: DocumentParser<string> = {
      id: "tracked", supports: () => true,
      parse: async (input) => {
        active += 1;
        maximum = Math.max(maximum, active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active -= 1;
        return { id: input, content: input, metadata: {} };
      }
    };
    const batch = new BatchDocumentProcessor(new DocumentProcessor().registerParser(parser), { concurrency: 2 });
    await batch.parseMany(["a", "b", "c", "d", "e"].map((input) => ({ input })));
    expect(maximum).toBe(2);
  });

  it("returns an empty result for an empty batch", async () => {
    await expect(createBatch().parseMany([])).resolves.toEqual([]);
  });

  it("rejects invalid concurrency values", () => {
    const processor = new DocumentProcessor().registerParser(new TestParser());
    expect(() => new BatchDocumentProcessor(processor, { concurrency: 0 })).toThrow(InvalidDocumentError);
    expect(() => new BatchDocumentProcessor(processor, { concurrency: 1.5 })).toThrow(InvalidDocumentError);
  });

  it("consumes async iterables incrementally and preserves input order", async () => {
    async function* source() {
      yield { input: "slow" }; yield { input: "fast" }; yield { input: "third" };
    }
    const results = [];
    for await (const result of createBatch().parseStream(source())) results.push(result);
    expect(results.map((result) => result.index)).toEqual([0, 1, 2]);
    expect(results.every((result) => result.success)).toBe(true);
  });

  it("applies backpressure between bounded windows", async () => {
    let produced = 0;
    async function* source() {
      for (const input of ["a", "b", "c", "d", "e"]) {
        produced += 1;
        yield { input };
      }
    }
    const iterator = createBatch(2).parseStream(source());
    await iterator.next();
    expect(produced).toBe(2);
    await iterator.next();
    await iterator.next();
    expect(produced).toBe(4);
    await iterator.return();
  });

  it("isolates failures from streamed inputs", async () => {
    async function* source() {
      yield { input: "ok" }; yield { input: "fail" }; yield { input: "also-ok" };
    }
    const results = [];
    for await (const result of createBatch().parseStream(source())) results.push(result);
    expect(results.map((result) => result.success)).toEqual([true, false, true]);
  });
});
