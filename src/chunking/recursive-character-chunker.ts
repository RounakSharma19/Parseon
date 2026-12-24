import type { DocumentChunk, ParsedDocument } from "../types/document.js";

export interface RecursiveCharacterChunkOptions {
  /** Maximum UTF-16 code units per chunk. Defaults to 1000. */
  chunkSize?: number;
  /** Number of trailing code units repeated at the start of the next chunk. */
  overlap?: number;
  /** Preferred split boundaries, ordered from strongest to weakest. */
  separators?: string[];
}

const DEFAULT_SEPARATORS = ["\n\n", "\n", ". ", " ", ""] as const;

/**
 * Splits text near natural boundaries while enforcing a maximum chunk size.
 *
 * The splitter prefers paragraph breaks, then line breaks, sentence endings,
 * and word boundaries. It falls back to a hard split only when no preferred
 * boundary is available in the current window.
 */
export class RecursiveCharacterChunker {
  private readonly chunkSize: number;
  private readonly overlap: number;
  private readonly separators: readonly string[];

  constructor(options: RecursiveCharacterChunkOptions = {}) {
    this.chunkSize = options.chunkSize ?? 1000;
    this.overlap = options.overlap ?? 150;
    this.separators = options.separators ?? [...DEFAULT_SEPARATORS];

    if (!Number.isInteger(this.chunkSize) || this.chunkSize <= 0) {
      throw new RangeError("chunkSize must be a positive integer.");
    }
    if (!Number.isInteger(this.overlap) || this.overlap < 0) {
      throw new RangeError("overlap must be a non-negative integer.");
    }
    if (this.overlap >= this.chunkSize) {
      throw new RangeError("overlap must be smaller than chunkSize.");
    }
    if (this.separators.some((separator) => typeof separator !== "string")) {
      throw new TypeError("Every separator must be a string.");
    }
    if (this.separators.length === 0 || this.separators[this.separators.length - 1] !== "") {
      throw new RangeError('separators must end with an empty string fallback ("").');
    }
  }

  chunk(document: ParsedDocument): DocumentChunk[] {
    const content = document.content.trim();
    if (!content) return [];

    const chunks: DocumentChunk[] = [];
    const minimumBoundary = Math.max(1, Math.floor(this.chunkSize * 0.5));
    let start = 0;

    while (start < content.length) {
      const limit = Math.min(start + this.chunkSize, content.length);
      let end = limit;

      if (limit < content.length) {
        for (const separator of this.separators) {
          if (!separator) continue;
          const boundary = content.lastIndexOf(separator, limit - separator.length);
          if (boundary >= start + minimumBoundary) {
            end = boundary + separator.length;
            break;
          }
        }
      }

      // Avoid cutting a UTF-16 surrogate pair in half.
      if (
        end < content.length &&
        end > start &&
        isHighSurrogate(content.charCodeAt(end - 1)) &&
        isLowSurrogate(content.charCodeAt(end))
      ) {
        end -= 1;
      }

      if (end <= start) end = limit;

      const text = content.slice(start, end).trim();
      if (text) {
        const index = chunks.length;
        chunks.push({
          id: `${document.id}:chunk:${index}`,
          documentId: document.id,
          content: text,
          index,
          metadata: { ...document.metadata }
        });
      }

      if (end >= content.length) break;

      let nextStart = Math.max(start + 1, end - this.overlap);
      if (
        nextStart > 0 &&
        nextStart < content.length &&
        isLowSurrogate(content.charCodeAt(nextStart)) &&
        isHighSurrogate(content.charCodeAt(nextStart - 1))
      ) {
        nextStart += 1;
      }
      start = nextStart;
    }

    return chunks;
  }
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}
