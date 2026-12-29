import type { BatchDocumentInput, BatchDocumentProcessorOptions, BatchParseResult } from "../types/batch.js";
import { InvalidDocumentError } from "./errors.js";
import { DocumentProcessor } from "./document-processor.js";

/** Bounded-concurrency parsing for arrays and incremental document sources. */
export class BatchDocumentProcessor {
  private readonly concurrency: number;

  constructor(private readonly processor: DocumentProcessor, options: BatchDocumentProcessorOptions = {}) {
    const concurrency = options.concurrency ?? 4;
    if (!Number.isInteger(concurrency) || concurrency < 1) {
      throw new InvalidDocumentError("Batch concurrency must be a positive integer.");
    }
    this.concurrency = concurrency;
  }

  async parseMany<TInput>(items: readonly BatchDocumentInput<TInput>[]): Promise<BatchParseResult[]> {
    const results: BatchParseResult[] = [];
    for await (const result of this.parseStream(items)) results.push(result);
    return results;
  }

  /** Yields ordered results from a bounded windowed iterable; no full input/result array is retained. */
  async *parseStream<TInput>(
    items: AsyncIterable<BatchDocumentInput<TInput>> | Iterable<BatchDocumentInput<TInput>>
  ): AsyncGenerator<BatchParseResult, void, undefined> {
    const iterator = Symbol.asyncIterator in Object(items)
      ? (items as AsyncIterable<BatchDocumentInput<TInput>>)[Symbol.asyncIterator]()
      : (items as Iterable<BatchDocumentInput<TInput>>)[Symbol.iterator]();
    let index = 0;
    let done = false;

    try {
      while (!done) {
        const window: Array<{ index: number; item: BatchDocumentInput<TInput> }> = [];
        while (window.length < this.concurrency) {
          const next = await iterator.next();
          if (next.done) {
            done = true;
            break;
          }
          window.push({ index, item: next.value });
          index += 1;
        }

        const results = await Promise.all(window.map(async ({ index: itemIndex, item }) => {
          try {
            const document = await this.processor.parse(item.input, item.document ?? {});
            return { index: itemIndex, success: true as const, document };
          } catch (error) {
            return { index: itemIndex, success: false as const, error };
          }
        }));
        for (const result of results) yield result;
      }
    } finally {
      if (!done && "return" in iterator && typeof iterator.return === "function") {
        await iterator.return();
      }
    }
  }
}
