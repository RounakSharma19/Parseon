import { describe, expect, it } from "vitest";
import { PdfParser } from "./pdf-parser.js";

describe("PdfParser", () => {
  const parser = new PdfParser();

  it("recognizes PDF byte input and respects MIME hints", () => {
    const bytes = new TextEncoder().encode("%PDF-1.4");
    expect(parser.supports(bytes, {})).toBe(true);
    expect(parser.supports(bytes, { mimeType: "application/pdf" })).toBe(true);
    expect(parser.supports(bytes, { mimeType: "text/plain" })).toBe(false);
    expect(parser.supports("not a PDF", {})).toBe(false);
  });

  it("rejects data without a PDF signature", async () => {
    await expect(
      parser.parse(new TextEncoder().encode("not a PDF"), {})
    ).rejects.toThrow("valid %PDF- signature");
  });

  it("extracts text and document metadata from a PDF", async () => {
    const parsed = await parser.parse(createPdfFixture("Hello Parseon PDF"), {
      source: "sample.pdf"
    });

    expect(parsed.content).toContain("Hello Parseon PDF");
    expect(parsed.id).toBe("sample.pdf");
    expect(parsed.source).toBe("sample.pdf");
    expect(parsed.mimeType).toBe("application/pdf");
    expect(parsed.metadata.pageCount).toBe(1);
  });

  it("rejects a PDF with no extractable text", async () => {
    await expect(parser.parse(createPdfFixture(""), {})).rejects.toThrow(
      "no extractable text"
    );
  });
});

function createPdfFixture(text: string): Uint8Array {
  const escaped = text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const stream = text
    ? `BT /F1 18 Tf 50 750 Td (${escaped}) Tj ET`
    : "BT ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }

  const xrefOffset = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
