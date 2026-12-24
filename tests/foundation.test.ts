import { describe, expect, it } from "vitest";

describe("Parseon foundation", () => {
  it("loads the public entry point", async () => {
    await expect(import("../src/index.ts")).resolves.toBeDefined();
  });
});
