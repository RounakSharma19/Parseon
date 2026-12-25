import mammoth from "mammoth";
import type { DocumentInput, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { InvalidDocumentError } from "../core/errors.js";

export type DocxInput = Uint8Array | ArrayBuffer;
export const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04] as const;

/** Extracts semantic text from DOCX files without attempting to reproduce Word layout. */
export class DocxParser implements DocumentParser<DocxInput> {
  readonly id = "docx";

  supports(input: unknown, document: DocumentInput): input is DocxInput {
    if (!(input instanceof Uint8Array) && !(input instanceof ArrayBuffer)) return false;
    const bytes = toUint8Array(input);
    return hasZipSignature(bytes) &&
      (document.mimeType === undefined || document.mimeType === DOCX_MIME_TYPE);
  }

  async parse(input: DocxInput, document: DocumentInput): Promise<ParsedDocument> {
    const bytes = toUint8Array(input);
    if (!hasZipSignature(bytes)) {
      throw new InvalidDocumentError("DOCX input must be a valid ZIP-based Office document.");
    }

    try {
      const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      const content = result.value.replace(/\r\n?/g, "\n").trim();
      if (!content) {
        throw new InvalidDocumentError("The DOCX contains no extractable text. Image-only documents require OCR.");
      }

      const warnings = result.messages
        .filter((message) => message.type === "warning")
        .map((message) => message.message.trim())
        .filter(Boolean);

      return {
        id: document.id ?? createDocxDocumentId(bytes, document.source),
        content,
        metadata: {
          ...(document.metadata ?? {}),
          ...(warnings.length > 0 ? { extractionWarnings: warnings } : {})
        },
        mimeType: DOCX_MIME_TYPE,
        ...(document.source ? { source: document.source } : {})
      };
    } catch (error) {
      if (error instanceof InvalidDocumentError) throw error;
      throw new InvalidDocumentError(`Unable to extract DOCX text: ${error instanceof Error ? error.message : "unknown DOCX error"}`);
    }
  }
}

function toUint8Array(input: DocxInput): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}
function hasZipSignature(bytes: Uint8Array): boolean {
  return bytes.length >= ZIP_SIGNATURE.length && ZIP_SIGNATURE.every((byte, index) => bytes[index] === byte);
}
function createDocxDocumentId(bytes: Uint8Array, source?: string): string {
  if (source?.trim()) return source;
  let hash = 2166136261;
  for (const byte of bytes) { hash ^= byte; hash = Math.imul(hash, 16777619); }
  return `docx-${(hash >>> 0).toString(16)}`;
}
