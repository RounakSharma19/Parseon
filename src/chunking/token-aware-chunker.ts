import type { DocumentChunk, ParsedDocument } from "../types/document.js";

/** Minimal adapter contract so applications can supply their model's tokenizer. */
export interface TokenCounter {
  countTokens(text: string): number;
}

export interface TokenAwareChunkOptions {
  /** Maximum token count for each chunk. Defaults to 500. */
  maxTokens?: number;
  /** Target number of trailing tokens repeated in the next chunk. Defaults to 50. */
  overlapTokens?: number;
  /** Token counter compatible with the target embedding or language model. */
  tokenizer: TokenCounter;
  /** Preferred split boundaries, ordered from strongest to weakest. */
  separators?: string[];
}

const DEFAULT_SEPARATORS = ["\n\n", "\n", ". ", " ", ""] as const;

/**
 * Creates chunks constrained by a caller-provided tokenizer.
 * Parseon does not bundle a model-specific tokenizer.
 */
export class TokenAwareChunker {
  private readonly maxTokens: number;
  private readonly overlapTokens: number;
  private readonly tokenizer: TokenCounter;
  private readonly separators: readonly string[];

  constructor(options: TokenAwareChunkOptions) {
    this.maxTokens = options.maxTokens ?? 500;
    this.overlapTokens = options.overlapTokens ?? 50;
    this.tokenizer = options.tokenizer;
    this.separators = options.separators ?? [...DEFAULT_SEPARATORS];

    if (!Number.isInteger(this.maxTokens) || this.maxTokens < 1) {
      throw new RangeError("maxTokens must be a positive integer.");
    }
    if (!Number.isInteger(this.overlapTokens) || this.overlapTokens < 0) {
      throw new RangeError("overlapTokens must be a non-negative integer.");
    }
    if (this.overlapTokens >= this.maxTokens) {
      throw new RangeError("overlapTokens must be smaller than maxTokens.");
    }
    if (!this.tokenizer || typeof this.tokenizer.countTokens !== "function") {
      throw new TypeError("A tokenizer with a countTokens(text) method is required.");
    }
    if (
      this.separators.length === 0 ||
      this.separators.some((separator) => typeof separator !== "string") ||
      this.separators[this.separators.length - 1] !== ""
    ) {
      throw new RangeError('separators must be strings and end with an empty string fallback ("").');
    }
  }

  chunk(document: ParsedDocument): DocumentChunk[] {
    const content = document.content.trim();
    if (!content) return [];

    const chunks: DocumentChunk[] = [];
    let start = 0;

    while (start < content.length) {
      const hardEnd = this.findMaximumEnd(content, start);
      let end = hardEnd;

      if (hardEnd < content.length) {
        const minimumBoundary = Math.max(start + 1, this.findMinimumEnd(content, start, hardEnd));
        for (const separator of this.separators) {
          if (!separator) continue;
          const boundary = content.lastIndexOf(separator, hardEnd - separator.length);
          const candidate = boundary + separator.length;
          if (boundary >= minimumBoundary && candidate > start &&
              this.tokenizer.countTokens(content.slice(start, candidate)) <= this.maxTokens) {
            end = candidate;
            break;
          }
        }
      }

      end = avoidSurrogateSplit(content, start, end);
      if (end <= start) {
        throw new RangeError("The tokenizer cannot fit the next Unicode character within maxTokens.");
      }

      const text = content.slice(start, end).trim();
      if (text) {
        const tokenCount = this.count(text);
        const index = chunks.length;
        chunks.push({
          id: `${document.id}:chunk:${index}`,
          documentId: document.id,
          content: text,
          index,
          metadata: {
            ...document.metadata,
            chunking: {
              strategy: "token-aware",
              tokenCount,
              maxTokens: this.maxTokens,
              overlapTokens: this.overlapTokens
            }
          }
        });
      }

      if (end >= content.length) break;
      start = this.findOverlapStart(content, start, end);
      if (start >= end) start = end;
    }

    return chunks;
  }

  private count(text: string): number {
    const count = this.tokenizer.countTokens(text);
    if (!Number.isInteger(count) || count < 0) {
      throw new TypeError("tokenizer.countTokens() must return a non-negative integer.");
    }
    return count;
  }

  private findMaximumEnd(content: string, start: number): number {
    let low = start + 1;
    let high = content.length;
    let best = start;

    while (low <= high) {
      const middle = safeMidpoint(low, high);
      const end = avoidSurrogateSplit(content, start, middle);
      if (end <= start) {
        low = middle + 1;
        continue;
      }
      if (this.count(content.slice(start, end)) <= this.maxTokens) {
        best = end;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }

    if (best === start) {
      const next = avoidSurrogateSplit(content, start, start + 2);
      if (next > start && this.count(content.slice(start, next)) <= this.maxTokens) return next;
      throw new RangeError("The tokenizer cannot fit the next Unicode character within maxTokens.");
    }
    return best;
  }

  private findMinimumEnd(content: string, start: number, hardEnd: number): number {
    const target = Math.max(1, Math.floor(this.maxTokens * 0.5));
    let low = start + 1;
    let high = hardEnd;
    let best = start + 1;

    while (low <= high) {
      const middle = avoidSurrogateSplit(content, start, safeMidpoint(low, high));
      if (this.count(content.slice(start, middle)) >= target) {
        best = middle;
        high = middle - 1;
      } else {
        low = middle + 1;
      }
    }
    return best;
  }

  private findOverlapStart(content: string, start: number, end: number): number {
    if (this.overlapTokens === 0) return end;
    let low = start + 1;
    let high = end;
    let best = end;

    while (low <= high) {
      const middle = avoidSurrogateSplit(content, start, safeMidpoint(low, high));
      if (this.count(content.slice(middle, end)) <= this.overlapTokens) {
        best = middle;
        high = middle - 1;
      } else {
        low = middle + 1;
      }
    }
    return Math.max(start + 1, best);
  }
}

function safeMidpoint(low: number, high: number): number {
  return Math.floor((low + high) / 2);
}

function avoidSurrogateSplit(content: string, start: number, end: number): number {
  if (
    end > start &&
    end < content.length &&
    isHighSurrogate(content.charCodeAt(end - 1)) &&
    isLowSurrogate(content.charCodeAt(end))
  ) return end - 1;
  return end;
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}
