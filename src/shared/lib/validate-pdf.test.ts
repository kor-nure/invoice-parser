import { describe, expect, it } from "vitest";
import { AppError } from "./app-error";
import { assertValidPdf, MAX_FILE_SIZE_BYTES } from "./validate-pdf";

const encode = (text: string) => new TextEncoder().encode(text);

function bytesWithHeader(header: number[], length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  bytes.set(header);
  return bytes;
}

const PDF_HEADER = [0x25, 0x50, 0x44, 0x46, 0x2d];
const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function codeOf(run: () => void): string | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof AppError ? error.code : "OTHER";
  }
  return undefined;
}

describe("assertValidPdf", () => {
  it("accepts PDF bytes", () => {
    expect(codeOf(() => assertValidPdf(encode("%PDF-1.7\n...")))).toBeUndefined();
  });

  it("accepts a PDF at exactly the size limit", () => {
    const bytes = bytesWithHeader(PDF_HEADER, MAX_FILE_SIZE_BYTES);

    expect(codeOf(() => assertValidPdf(bytes))).toBeUndefined();
  });

  it("rejects an empty file as unreadable", () => {
    expect(codeOf(() => assertValidPdf(new Uint8Array()))).toBe("UNREADABLE_PDF");
  });

  it("rejects a file over the size limit", () => {
    const bytes = bytesWithHeader(PDF_HEADER, MAX_FILE_SIZE_BYTES + 1);

    expect(codeOf(() => assertValidPdf(bytes))).toBe("FILE_TOO_LARGE");
  });

  it("rejects PNG bytes even when the file is named .pdf", () => {
    const bytes = bytesWithHeader(PNG_HEADER, 100);

    expect(codeOf(() => assertValidPdf(bytes))).toBe("INVALID_FILE_TYPE");
  });

  it("rejects a file shorter than the signature", () => {
    expect(codeOf(() => assertValidPdf(encode("%PD")))).toBe("INVALID_FILE_TYPE");
  });
});
