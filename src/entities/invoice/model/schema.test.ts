import { describe, expect, it } from "vitest";
import { extractedInvoiceSchema, normalizeCurrency } from "./schema";

describe("normalizeCurrency", () => {
  it("keeps a 3-letter uppercase code", () => {
    expect(normalizeCurrency("EUR")).toBe("EUR");
  });

  it.each(["DOLLAR", "us$", "eur", "EU", "", "€"])("turns %j into null", (value) => {
    expect(normalizeCurrency(value)).toBeNull();
  });

  it("keeps null as null", () => {
    expect(normalizeCurrency(null)).toBeNull();
  });
});

describe("extractedInvoiceSchema", () => {
  it("accepts a complete result", () => {
    const result = extractedInvoiceSchema.safeParse({
      currency: "USD",
      currencyEvidence: "Amount due $25.00",
      lineItems: [{ description: "Pro Plan", amount: 25, discount: 0 }],
      total: 25,
    });

    expect(result.success).toBe(true);
  });

  it("accepts an unknown currency and a missing total", () => {
    const result = extractedInvoiceSchema.safeParse({
      currency: null,
      currencyEvidence: "",
      lineItems: [],
      total: null,
    });

    expect(result.success).toBe(true);
  });

  it("rejects amounts that are not numbers", () => {
    const result = extractedInvoiceSchema.safeParse({
      currency: "EUR",
      currencyEvidence: "",
      lineItems: [{ description: "Item", amount: "19.572,00", discount: 0 }],
      total: 19572,
    });

    expect(result.success).toBe(false);
  });
});
