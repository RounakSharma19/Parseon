import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { DOCX_MIME_TYPE, DocxParser } from "./docx-parser.js";

const FIXTURE = "UEsDBBQAAAAIADeymV15bjPX6AAAAK0BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH1QyU7DMBD9FWuuKHHggBCK0wPLETiUDxjZk8SqN3nc0v49Tlt6QIXjzFv1+tXeO7GjzDYGBbdtB4KCjsaGScHn+rV5AMEFg0EXAyk4EMNq6NeHRCyqNrCCuZT0KCXrmTxyGxOFiowxeyz1zJNMqDc4kbzrunupYygUSlMWDxj6Zxpx64p42df3qUcmxyCeTsQlSwGm5KzGUnG5C+ZXSnNOaKvyyOHZJr6pBJBXExbk74Cz7r0Ok60h8YG5vKGvLPkVs5Em6q2vyvZ/mys94zhaTRf94pZy1MRcF/euvSAebfjpL49zD99QSwMEFAAAAAgAN7KZXZv9N+qtAAAAKQEAAAsAAABfcmVscy8ucmVsc43POw7CMAwG4KtE3mlaBoRQ0y4IqSsqB7ASN61oHkrCo7cnAwNFDIy2f3+W6/ZpZnanECdnBVRFCYysdGqyWsClP232wGJCq3B2lgQsFKFt6jPNmPJKHCcfWTZsFDCm5A+cRzmSwVg4TzZPBhcMplwGzT3KK2ri27Lc8fBpwNpknRIQOlUB6xdP/9huGCZJRydvhmz6ceIrkWUMmpKAhwuKq3e7yCzwpuarF5sXUEsDBBQAAAAIADeymV2WzaqEqwAAAOYAAAARAAAAd29yZC9kb2N1bWVudC54bWxFjjEOwjAMRa8SZYcUBoSqtgwgxAYDSKwhMbRSYld2oHB7mjKwPMvf1tOvNu8Y1AtYOsJaL+aFVoCOfIePWl/O+9laK0kWvQ2EUOsPiN401VB6cs8ImNQoQCmHWrcp9aUx4lqIVubUA463O3G0aVz5YQZi3zM5EBn9MZhlUaxMtB3qrLyR/+TZZ3BGag4QAqmTZQFCtTtur5XJeSZPnL4FXDqxmYKfxvwrNl9QSwECFAMUAAAACAA3spldeW4z1+gAAACtAQAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIUAxQAAAAIADeymV2b/TfqrQAAACkBAAALAAAAAAAAAAAAAACAARkBAABfcmVscy8ucmVsc1BLAQIUAxQAAAAIADeymV2WzaqEqwAAAOYAAAARAAAAAAAAAAAAAACAAe8BAAB3b3JkL2RvY3VtZW50LnhtbFBLBQYAAAAAAwADALkAAADJAgAAAAA=";

describe("DocxParser", () => {
  const parser = new DocxParser();
  it("recognizes DOCX bytes and respects MIME hints", () => {
    const bytes = fixture();
    expect(parser.supports(bytes, {})).toBe(true);
    expect(parser.supports(bytes, { mimeType: DOCX_MIME_TYPE })).toBe(true);
    expect(parser.supports(bytes, { mimeType: "application/pdf" })).toBe(false);
    expect(parser.supports("not DOCX", {})).toBe(false);
  });
  it("extracts text and preserves metadata", async () => {
    const parsed = await parser.parse(fixture(), { source: "sample.docx", metadata: { department: "engineering" } });
    expect(parsed.content).toContain("Hello Parseon DOCX");
    expect(parsed.id).toBe("sample.docx");
    expect(parsed.source).toBe("sample.docx");
    expect(parsed.mimeType).toBe(DOCX_MIME_TYPE);
    expect(parsed.metadata.department).toBe("engineering");
  });
  it("accepts ArrayBuffer input", async () => {
    const bytes = fixture();
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const parsed = await parser.parse(buffer, {});
    expect(parsed.content).toContain("Hello Parseon DOCX");
    expect(parsed.id).toMatch(/^docx-/);
  });
  it("rejects data without a ZIP signature", async () => {
    await expect(parser.parse(new TextEncoder().encode("not DOCX"), {})).rejects.toThrow("ZIP-based Office document");
  });
  it("rejects malformed ZIP content", async () => {
    await expect(parser.parse(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), {})).rejects.toThrow("Unable to extract DOCX text");
  });
});
function fixture(): Uint8Array { return new Uint8Array(Buffer.from(FIXTURE, "base64")); }
