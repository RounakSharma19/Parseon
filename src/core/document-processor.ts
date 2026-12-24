import type { DocumentInput, DocumentMetadata, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { DuplicateParserError, InvalidDocumentError, NoParserFoundError } from "./errors.js";

interface RegisteredParser {
  id: string;
  supports(input: unknown, document: DocumentInput): boolean | Promise<boolean>;
  parse(input: unknown, document: DocumentInput): Promise<ParsedDocument>;
}

/** Coordinates parser selection and produces normalized document records. */
export class DocumentProcessor {
  private readonly parsers: RegisteredParser[] = [];

  registerParser<TInput>(parser: DocumentParser<TInput>): this {
    if (!parser.id.trim()) {
      throw new InvalidDocumentError("Parser id must not be empty.");
    }
    if (this.parsers.some((registered) => registered.id === parser.id)) {
      throw new DuplicateParserError(parser.id);
    }

    this.parsers.push({
      id: parser.id,
      supports: (input, document) => parser.supports(input as TInput, document),
      parse: (input, document) => parser.parse(input as TInput, document)
    });
    return this;
  }

  unregisterParser(parserId: string): boolean {
    const index = this.parsers.findIndex((parser) => parser.id === parserId);
    if (index === -1) return false;
    this.parsers.splice(index, 1);
    return true;
  }

  getParserIds(): string[] {
    return this.parsers.map((parser) => parser.id);
  }

  async parse<TInput>(input: TInput, document: DocumentInput = {}): Promise<ParsedDocument> {
    const parser = await this.findParser(input, document);
    const parsed = await parser.parse(input, document);

    if (!parsed.content.trim()) {
      throw new InvalidDocumentError("The parser returned an empty document.");
    }

    const id = document.id ?? parsed.id;
    if (!id?.trim()) {
      throw new InvalidDocumentError("A parsed document must have a non-empty id.");
    }

    const metadata: DocumentMetadata = {
      ...parsed.metadata,
      ...(document.metadata ?? {})
    };

    return {
      id,
      content: parsed.content,
      metadata,
      ...(document.source ?? parsed.source
        ? { source: document.source ?? parsed.source }
        : {}),
      ...(document.mimeType ?? parsed.mimeType
        ? { mimeType: document.mimeType ?? parsed.mimeType }
        : {})
    };
  }

  private async findParser<TInput>(
    input: TInput,
    document: DocumentInput
  ): Promise<RegisteredParser> {
    for (const parser of this.parsers) {
      if (await parser.supports(input, document)) return parser;
    }
    throw new NoParserFoundError();
  }
}
