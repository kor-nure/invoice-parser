import { describe, expect, it } from "vitest";
import { convertAmount } from "./convert";
import type { ExchangeRates } from "./currency";

const USD_RATES: ExchangeRates = {
  base: "USD",
  date: "2026-12-04",
  rates: { USD: 1, EUR: 0.9234, GBP: 0.7722 },
};

describe("convertAmount", () => {
  it("converts 100 USD to 92.34 EUR", () => {
    const result = convertAmount(100, USD_RATES);

    expect(result.EUR).toBeCloseTo(92.34, 10);
  });

  it("keeps the source amount exactly as given", () => {
    const result = convertAmount(1234.56, USD_RATES);

    expect(result.USD).toBe(1234.56);
  });

  it("does not round converted amounts", () => {
    const result = convertAmount(1, USD_RATES);

    expect(result.GBP).toBe(0.7722);
  });

  it("converts each amount on its own, so a total is not a sum of converted lines", () => {
    const lines = [0.01, 0.01, 0.01];
    const printedTotal = 0.05;

    const convertedTotal = convertAmount(printedTotal, USD_RATES).EUR;
    const sumOfConvertedLines = lines
      .map((line) => convertAmount(line, USD_RATES).EUR)
      .reduce((sum, value) => sum + value, 0);

    expect(convertedTotal).toBeCloseTo(0.05 * 0.9234, 10);
    expect(convertedTotal).not.toBeCloseTo(sumOfConvertedLines, 10);
  });
});
