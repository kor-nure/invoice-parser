import { describe, expect, it } from "vitest";
import type { ExchangeRates } from "@/entities/currency/model/currency";
import { buildParsedInvoice } from "./build-parsed-invoice";

const EUR_RATES: ExchangeRates = {
  base: "EUR",
  date: "2026-12-04",
  rates: { EUR: 1, USD: 1.08, GBP: 0.83 },
};

describe("buildParsedInvoice", () => {
  it("keeps source amounts as extracted and converts the others", () => {
    const result = buildParsedInvoice({
      lineItems: [{ description: "Support hours", amount: 336 }],
      total: 336,
      totalIsCalculated: false,
      exchangeRates: EUR_RATES,
    });

    expect(result.sourceCurrency).toBe("EUR");
    expect(result.lines[0].amounts.EUR).toBe(336);
    expect(result.lines[0].amounts.USD).toBeCloseTo(362.88, 10);
    expect(result.lines[0].amounts.GBP).toBeCloseTo(278.88, 10);
    expect(result.ratesDate).toBe("2026-12-04");
  });

  it("shows the total as printed when the lines do not add up to it", () => {
    const result = buildParsedInvoice({
      lineItems: [
        { description: "A", amount: 60 },
        { description: "B", amount: 40 },
      ],
      total: 105,
      totalIsCalculated: false,
      exchangeRates: EUR_RATES,
    });

    expect(result.total.EUR).toBe(105);
    expect(result.total.USD).toBeCloseTo(105 * 1.08, 10);
  });

  it("keeps the order of the lines and negative amounts", () => {
    const result = buildParsedInvoice({
      lineItems: [
        { description: "Plan", amount: 25 },
        { description: "Discount", amount: -5 },
      ],
      total: 20,
      totalIsCalculated: false,
      exchangeRates: EUR_RATES,
    });

    expect(result.lines.map((line) => line.description)).toEqual(["Plan", "Discount"]);
    expect(result.lines[1].amounts.EUR).toBe(-5);
  });

  it("carries the calculated-total flag", () => {
    const result = buildParsedInvoice({
      lineItems: [{ description: "Item", amount: 12 }],
      total: 12,
      totalIsCalculated: true,
      exchangeRates: EUR_RATES,
    });

    expect(result.totalIsCalculated).toBe(true);
  });
});
