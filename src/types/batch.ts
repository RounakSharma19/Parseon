import type { DocumentInput, ParsedDocument } from "./document.js";

export interface BatchDocumentInput<TInput = unknown> {
  input: TInput;
  document?: DocumentInput;
}

export interface BatchDocumentProcessorOptions {
  /** Maximum number of documents parsed at the same time. Defaults to 4. */
  concurrency?: number;
}

export type BatchParseResult =
  | { index: number; success: true; document: ParsedDocument }
  | { index: number; success: false; error: unknown };
