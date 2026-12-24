import type { DocumentInput, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { InvalidDocumentError } from "../core/errors.js";

/** Parses an in-memory string without adding format-specific dependencies. */
export class PlainTextParser implements DocumentParser<string> {
  readonly id = "plain-text";

  supports(input: unknown, document: DocumentInput): input is string {
    return typeof input === "string" &&
      (document.mimeType === undefined ||
        document.mimeType === "text/plain" ||
        document.mimeType === "text/markdown");
  }

  async parse(input: string, document: DocumentInput): Promise<ParsedDocument> {
    const content = input.replace(/\r\n?/g, "\n").trim();
    if (!content) {
      throw new InvalidDocumentError("Plain-text input must not be empty.");
    }

    return {
      id: document.id ?? createDocumentId(document.source, content),
      content,
      metadata: { ...(document.metadata ?? {}) },
      ...(document.source ? { source: document.source } : {}),
      ...(document.mimeType ? { mimeType: document.mimeType } : {})
    };
  }
}

function createDocumentId(source: string | undefined, content: string): string {
  if (source?.trim()) return source;
  let hash = 2166136261;
  for (let index = 0; index < content.length; index += 1) {
    hash ^= content.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `text-${(hash >>> 0).toString(16)}`;
}
