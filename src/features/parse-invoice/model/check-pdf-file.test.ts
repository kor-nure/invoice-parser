import { describe, expect, it } from "vitest";
import { checkPdfFile } from "./check-pdf-file";

const MB = 1024 * 1024;

describe("checkPdfFile", () => {
  it("accepts a PDF", () => {
    expect(checkPdfFile({ name: "a.pdf", type: "application/pdf", size: 1000 })).toBeNull();
  });

  it("accepts a .pdf file whose browser type is empty", () => {
    expect(checkPdfFile({ name: "A.PDF", type: "", size: 1000 })).toBeNull();
  });

  it("accepts a file of exactly 10 MB", () => {
    expect(checkPdfFile({ name: "a.pdf", type: "application/pdf", size: 10 * MB })).toBeNull();
  });

  it("rejects a PNG", () => {
    expect(checkPdfFile({ name: "a.png", type: "image/png", size: 1000 })).toBe(
      "Only PDF files are supported.",
    );
  });

  it("rejects a non-PDF even when it is named .pdf", () => {
    expect(checkPdfFile({ name: "a.pdf", type: "image/png", size: 1000 })).toBe(
      "Only PDF files are supported.",
    );
  });

  it("rejects a file over 10 MB", () => {
    expect(
      checkPdfFile({ name: "a.pdf", type: "application/pdf", size: 10 * MB + 1 }),
    ).toBe("The file is too large. The limit is 10 MB.");
  });

  it("rejects an empty file", () => {
    expect(checkPdfFile({ name: "a.pdf", type: "application/pdf", size: 0 })).toBe(
      "We could not read this PDF. Try another file.",
    );
  });
});
