import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { DocumentInput, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { InvalidDocumentError } from "../core/errors.js";

export type PdfInput = Uint8Array | ArrayBuffer;

const PDF_SIGNATURE = "%PDF-";

/**
 * Extracts selectable text from PDF files using Mozilla PDF.js.
 *
 * Scanned/image-only PDFs require OCR and intentionally produce an empty-text
 * error rather than silently returning an unusable document.
 */
export class PdfParser implements DocumentParser<PdfInput> {
  readonly id = "pdf";

  supports(input: unknown, document: DocumentInput): input is PdfInput {
    if (!(input instanceof Uint8Array) && !(input instanceof ArrayBuffer)) {
      return false;
    }

    const bytes = toUint8Array(input);
    const signatureMatches = hasPdfSignature(bytes);
    const mimeTypeMatches =
      document.mimeType === undefined ||
      document.mimeType === "application/pdf";

    return signatureMatches && mimeTypeMatches;
  }

  async parse(input: PdfInput, document: DocumentInput): Promise<ParsedDocument> {
    const bytes = toUint8Array(input);
    if (!hasPdfSignature(bytes)) {
      throw new InvalidDocumentError("PDF input must begin with a valid %PDF- signature.");
    }

    const loadingTask = getDocument({
      data: new Uint8Array(bytes),
      useSystemFonts: true
    });

    try {
      const pdf = await loadingTask.promise;
      const pages: string[] = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item) => "str" in item)
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (pageText) pages.push(pageText);
      }

      const content = pages.join("\n\n").trim();
      if (!content) {
        throw new InvalidDocumentError(
          "The PDF contains no extractable text. Scanned PDFs require OCR."
        );
      }

      const metadata = await pdf.getMetadata();
      const info = metadata.info as Record<string, unknown>;
      const title = typeof info.Title === "string" ? info.Title.trim() : "";

      return {
        id: document.id ?? createPdfDocumentId(bytes, document.source),
        content,
        metadata: {
          ...(document.metadata ?? {}),
          pageCount: pdf.numPages,
          ...(title ? { title } : {})
        },
        mimeType: "application/pdf",
        ...(document.source ? { source: document.source } : {})
      };
    } catch (error) {
      if (error instanceof InvalidDocumentError) throw error;
      throw new InvalidDocumentError(
        `Unable to extract PDF text: ${error instanceof Error ? error.message : "unknown PDF error"}`
      );
    } finally {
      // Destroy the loading task to release PDF.js worker and document resources.
      await loadingTask.destroy().catch(() => undefined);
    }
  }
}

function toUint8Array(input: PdfInput): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_SIGNATURE.length) return false;
  return new TextDecoder().decode(bytes.subarray(0, PDF_SIGNATURE.length)) === PDF_SIGNATURE;
}

function createPdfDocumentId(bytes: Uint8Array, source?: string): string {
  if (source?.trim()) return source;
  let hash = 2166136261;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return `pdf-${(hash >>> 0).toString(16)}`;
}
