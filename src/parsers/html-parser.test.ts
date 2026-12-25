import { describe, expect, it } from "vitest";
import { HTML_MIME_TYPE, HtmlParser } from "./html-parser.js";

describe("HtmlParser", () => {
  const parser = new HtmlParser();

  it("recognizes HTML strings and respects MIME hints", () => {
    expect(parser.supports("<p>Hello</p>", {})).toBe(true);
    expect(parser.supports("plain text", {})).toBe(false);
    expect(parser.supports("plain text", { mimeType: HTML_MIME_TYPE })).toBe(true);
    expect(parser.supports("<p>Hello</p>", { mimeType: "text/plain" })).toBe(false);
    expect(parser.supports(new Uint8Array(), { mimeType: HTML_MIME_TYPE })).toBe(false);
  });

  it("extracts semantic text, block boundaries, and useful metadata", async () => {
    const parsed = await parser.parse(`<!doctype html>
      <html lang="en"><head><title>Parseon guide</title>
      <meta name="description" content="A parser guide"></head>
      <body><main><h1>Getting started</h1><p>Hello <strong>Parseon</strong>.</p>
      <script>ignoreThis()</script><style>.hidden { display:none }</style>
      <h2>Next steps</h2><ul><li>Install</li><li>Configure</li></ul></main></body></html>`, {
        source: "guide.html",
        metadata: { team: "platform" }
      });

    expect(parsed.content).toContain("Getting started");
    expect(parsed.content).toContain("Hello Parseon.");
    expect(parsed.content).toContain("Install");
    expect(parsed.content).not.toContain("ignoreThis");
    expect(parsed.content).not.toContain("display:none");
    expect(parsed.id).toBe("guide.html");
    expect(parsed.source).toBe("guide.html");
    expect(parsed.mimeType).toBe(HTML_MIME_TYPE);
    expect(parsed.metadata.title).toBe("Parseon guide");
    expect(parsed.metadata.description).toBe("A parser guide");
    expect(parsed.metadata.language).toBe("en");
    expect(parsed.metadata.headings).toEqual(["Getting started", "Next steps"]);
    expect(parsed.metadata.team).toBe("platform");
  });

  it("decodes HTML entities and includes image alt text", async () => {
    const parsed = await parser.parse("<article><p>Tom &amp; Jerry&nbsp;guide</p><img alt='Architecture diagram'></article>", {});
    expect(parsed.content).toContain("Tom & Jerry guide");
    expect(parsed.content).toContain("Architecture diagram");
  });

  it("accepts fragments and malformed-but-recoverable HTML", async () => {
    const parsed = await parser.parse("<h1>Fragment</h1><p>Recovered <b>markup", {});
    expect(parsed.content).toContain("Fragment");
    expect(parsed.content).toContain("Recovered markup");
  });

  it("rejects empty or textless HTML", async () => {
    await expect(parser.parse("   ", {})).rejects.toThrow("non-empty string");
    await expect(parser.parse("<html><head><title>Only title</title></head></html>", {}))
      .rejects.toThrow("no extractable text");
  });

  it("generates deterministic identifiers when no source is supplied", async () => {
    const html = "<p>stable content</p>";
    const first = await parser.parse(html, {});
    const second = await parser.parse(html, {});
    expect(first.id).toBe(second.id);
    expect(first.id).toMatch(/^html-/);
  });
});
