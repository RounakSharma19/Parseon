/**
 * Core document contracts used throughout Parseon.
 * Parser-specific and provider-specific details intentionally stay out of this layer.
 */

export type MetadataValue =
  | string
  | number
  | boolean
  | null
  | MetadataValue[]
  | { [key: string]: MetadataValue };

export type DocumentMetadata = Record<string, MetadataValue>;

export interface DocumentInput {
  /** Stable identifier supplied by the caller when available. */
  id?: string;
  /** Original source location, such as a path, URL, or object key. */
  source?: string;
  /** MIME type or format hint. */
  mimeType?: string;
  /** Optional metadata to preserve through processing. */
  metadata?: DocumentMetadata;
}

export interface ParsedDocument {
  id: string;
  content: string;
  metadata: DocumentMetadata;
  source?: string;
  mimeType?: string;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  index: number;
  metadata: DocumentMetadata;
}
