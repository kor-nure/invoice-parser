import { describe, expect, it } from "vitest";
import {
  AppError,
  createUnsupportedCurrencyError,
  type AppErrorCode,
} from "./app-error";

const CASES: [AppErrorCode, number, string][] = [
  ["INVALID_FILE_TYPE", 400, "Only PDF files are supported."],
  ["FILE_TOO_LARGE", 413, "The file is too large. The limit is 10 MB."],
  ["UNREADABLE_PDF", 422, "We could not read this PDF. Try another file."],
  ["NO_LINE_ITEMS", 422, "We could not find invoice line items in this PDF."],
  ["CURRENCY_UNKNOWN", 422, "Could not identify the invoice currency."],
  [
    "CURRENCY_UNSUPPORTED",
    422,
    "This invoice currency is not supported. Only USD, EUR and GBP are supported.",
  ],
  ["EXTRACTION_FAILED", 502, "Invoice reading failed. Please try again."],
  ["RATES_FAILED", 502, "Could not load exchange rates. Please try again."],
  ["INTERNAL", 500, "Something went wrong. Please try again."],
];

describe("AppError", () => {
  it.each(CASES)("%s maps to status %i and its message", (code, status, message) => {
    const error = new AppError(code);

    expect(error.code).toBe(code);
    expect(error.status).toBe(status);
    expect(error.message).toBe(message);
  });

  it("is an Error and keeps the cause", () => {
    const cause = new Error("boom");
    const error = new AppError("INTERNAL", { cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.cause).toBe(cause);
  });

  it("names the currency for an unsupported currency", () => {
    const error = createUnsupportedCurrencyError("JPY");

    expect(error.code).toBe("CURRENCY_UNSUPPORTED");
    expect(error.message).toBe(
      "This invoice is in JPY. Only USD, EUR and GBP are supported.",
    );
  });
});
