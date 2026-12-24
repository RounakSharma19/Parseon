import type { DocumentChunk, ParsedDocument } from "../types/document.js";

export interface CharacterChunkOptions {
  /** Maximum number of JavaScript characters in each chunk. */
  chunkSize?: number;
  /** Number of trailing characters repeated in the next chunk. */
  overlap?: number;
}

export class CharacterChunker {
  private readonly chunkSize: number;
  private readonly overlap: number;

  constructor(options: CharacterChunkOptions = {}) {
    this.chunkSize = options.chunkSize ?? 1000;
    this.overlap = options.overlap ?? 150;

    if (!Number.isInteger(this.chunkSize) || this.chunkSize <= 0) {
      throw new RangeError("chunkSize must be a positive integer.");
    }
    if (!Number.isInteger(this.overlap) || this.overlap < 0) {
      throw new RangeError("overlap must be a non-negative integer.");
    }
    if (this.overlap >= this.chunkSize) {
      throw new RangeError("overlap must be smaller than chunkSize.");
    }
  }

  chunk(document: ParsedDocument): DocumentChunk[] {
    const content = document.content.trim();
    if (!content) return [];

    const chunks: DocumentChunk[] = [];
    const step = this.chunkSize - this.overlap;
    let start = 0;

    while (start < content.length) {
      const end = Math.min(start + this.chunkSize, content.length);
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
      if (end === content.length) break;
      start += step;
    }

    return chunks;
  }
}
