import type { BatchDocumentInput, BatchDocumentProcessorOptions, BatchParseResult } from "../types/batch.js";
import { InvalidDocumentError } from "./errors.js";
import { DocumentProcessor } from "./document-processor.js";

/**
 * Runs independent document parses with bounded concurrency.
 * Results retain input order and failures are isolated to their own item.
 */
export class BatchDocumentProcessor {
  private readonly concurrency: number;

  constructor(
    private readonly processor: DocumentProcessor,
    options: BatchDocumentProcessorOptions = {}
  ) {
    const concurrency = options.concurrency ?? 4;
    if (!Number.isInteger(concurrency) || concurrency < 1) {
      throw new InvalidDocumentError("Batch concurrency must be a positive integer.");
    }
    this.concurrency = concurrency;
  }

  async parseMany<TInput>(
    items: readonly BatchDocumentInput<TInput>[]
  ): Promise<BatchParseResult[]> {
    if (items.length === 0) return [];

    const results = new Array<BatchParseResult>(items.length);
    let nextIndex = 0;

    const worker = async (): Promise<void> => {
      while (true) {
        const index = nextIndex;
        nextIndex += 1;
        if (index >= items.length) return;

        const item = items[index]!;
        try {
          const document = await this.processor.parse(item.input, item.document ?? {});
          results[index] = { index, success: true, document };
        } catch (error) {
          results[index] = { index, success: false, error };
        }
      }
    };

    const workerCount = Math.min(this.concurrency, items.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return results;
  }
}
