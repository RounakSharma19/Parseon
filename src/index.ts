export type {
  DocumentChunk,
  DocumentInput,
  DocumentMetadata,
  MetadataValue,
  ParsedDocument
} from "./types/document.js";

export type { DocumentParser, ParseOptions } from "./types/processor.js";
export type { BatchDocumentInput, BatchDocumentProcessorOptions, BatchParseResult } from "./types/batch.js";

export { DocumentProcessor } from "./core/document-processor.js";
export { BatchDocumentProcessor } from "./core/batch-document-processor.js";
export {
  DuplicateParserError,
  InvalidDocumentError,
  NoParserFoundError,
  ParseonError
} from "./core/errors.js";
export { CharacterChunker } from "./chunking/character-chunker.js";
export type { CharacterChunkOptions } from "./chunking/character-chunker.js";
export { RecursiveCharacterChunker } from "./chunking/recursive-character-chunker.js";
export type { RecursiveCharacterChunkOptions } from "./chunking/recursive-character-chunker.js";
export { TokenAwareChunker } from "./chunking/token-aware-chunker.js";
export type { TokenAwareChunkOptions, TokenCounter } from "./chunking/token-aware-chunker.js";
export { PlainTextParser } from "./parsers/plain-text-parser.js";
export { PdfParser } from "./parsers/pdf-parser.js";
export { DOCX_MIME_TYPE, DocxParser } from "./parsers/docx-parser.js";
export { HTML_MIME_TYPE, HtmlParser } from "./parsers/html-parser.js";
export type { HtmlInput } from "./parsers/html-parser.js";
export type { DocxInput } from "./parsers/docx-parser.js";
export type { PdfInput } from "./parsers/pdf-parser.js";

export const PARSEON_VERSION = "0.1.0" as const;
