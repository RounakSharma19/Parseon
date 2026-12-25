import { parse } from "parse5";
import type { DocumentInput, ParsedDocument } from "../types/document.js";
import type { DocumentParser } from "../types/processor.js";
import { InvalidDocumentError } from "../core/errors.js";

export type HtmlInput = string;
export const HTML_MIME_TYPE = "text/html";

const BLOCK_ELEMENTS = new Set([
  "address", "article", "aside", "blockquote", "dd", "div", "dl", "dt",
  "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3",
  "h4", "h5", "h6", "header", "hr", "li", "main", "nav", "ol", "p",
  "pre", "section", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "ul"
]);
const IGNORED_ELEMENTS = new Set(["head", "script", "style", "noscript", "template", "svg"]);
const HTML_HINT = /<!doctype\s+html|<html\b|<head\b|<body\b|<(?:article|aside|blockquote|div|h[1-6]|main|nav|ol|p|section|table|ul)\b/i;

interface HtmlNode {
  nodeName: string;
  tagName?: string;
  value?: string;
  attrs?: Array<{ name: string; value: string }>;
  childNodes?: HtmlNode[];
}

/** Parses HTML into normalized, structure-aware text for downstream RAG chunking. */
export class HtmlParser implements DocumentParser<HtmlInput> {
  readonly id = "html";

  supports(input: unknown, document: DocumentInput): input is HtmlInput {
    if (typeof input !== "string") return false;
    return document.mimeType === undefined
      ? HTML_HINT.test(input)
      : document.mimeType === HTML_MIME_TYPE;
  }

  async parse(input: HtmlInput, document: DocumentInput): Promise<ParsedDocument> {
    if (typeof input !== "string" || !input.trim()) {
      throw new InvalidDocumentError("HTML input must be a non-empty string.");
    }

    try {
      const tree = parse(input) as unknown as HtmlNode;
      const metadata = extractMetadata(tree);
      const content = extractText(tree).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

      if (!content) {
        throw new InvalidDocumentError("The HTML document contains no extractable text.");
      }

      return {
        id: document.id ?? createHtmlDocumentId(input, document.source),
        content,
        metadata: {
          ...(document.metadata ?? {}),
          ...metadata
        },
        mimeType: HTML_MIME_TYPE,
        ...(document.source ? { source: document.source } : {})
      };
    } catch (error) {
      if (error instanceof InvalidDocumentError) throw error;
      throw new InvalidDocumentError(
        `Unable to extract HTML text: ${error instanceof Error ? error.message : "unknown HTML error"}`
      );
    }
  }
}

function extractText(root: HtmlNode): string {
  let output = "";

  const visit = (node: HtmlNode): void => {
    if (node.nodeName === "#text") {
      output += node.value ?? "";
      return;
    }
    const tag = node.tagName?.toLowerCase();
    if (tag && IGNORED_ELEMENTS.has(tag)) return;

    if (tag && BLOCK_ELEMENTS.has(tag) && output && !output.endsWith("\n")) output += "\n";
    if (tag === "br" || tag === "hr") output += "\n";

    if (tag === "img") {
      const alt = node.attrs?.find((attribute) => attribute.name === "alt")?.value;
      if (alt?.trim()) output += ` ${alt.trim()} `;
    }

    for (const child of node.childNodes ?? []) visit(child);
    if (tag && BLOCK_ELEMENTS.has(tag)) output += "\n";
  };

  visit(root);
  return output
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n");
}

function extractMetadata(root: HtmlNode): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  const headings: string[] = [];

  const visit = (node: HtmlNode): void => {
    const tag = node.tagName?.toLowerCase();
    if (tag === "title") {
      const title = getNodeText(node).trim();
      if (title) result.title = title;
    }
    if (tag === "html") {
      const language = node.attrs?.find((attribute) => attribute.name === "lang")?.value;
      if (language?.trim()) result.language = language.trim();
    }
    if (tag === "meta") {
      const name = node.attrs?.find((attribute) => attribute.name.toLowerCase() === "name")?.value?.toLowerCase();
      const content = node.attrs?.find((attribute) => attribute.name.toLowerCase() === "content")?.value?.trim();
      if (name === "description" && content) result.description = content;
    }
    if (tag && /^h[1-6]$/.test(tag)) {
      const heading = getNodeText(node).trim();
      if (heading) headings.push(heading);
    }
    for (const child of node.childNodes ?? []) visit(child);
  };

  visit(root);
  if (headings.length) result.headings = headings;
  return result;
}

function getNodeText(node: HtmlNode): string {
  if (node.nodeName === "#text") return node.value ?? "";
  return (node.childNodes ?? []).map(getNodeText).join(" ");
}

function createHtmlDocumentId(input: string, source?: string): string {
  if (source?.trim()) return source;
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `html-${(hash >>> 0).toString(16)}`;
}
