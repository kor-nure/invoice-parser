import { describe, expect, it } from "vitest";
import {
  assertSupportedCurrency,
  getTargetCurrencies,
  isSupportedCurrency,
} from "./currency";

describe("assertSupportedCurrency", () => {
  it("accepts GBP", () => {
    expect(assertSupportedCurrency("GBP")).toBe("GBP");
  });

  it("rejects JPY with a message that names it", () => {
    expect(() => assertSupportedCurrency("JPY")).toThrowError(
      "This invoice is in JPY. Only USD, EUR and GBP are supported.",
    );
  });

  it("rejects lowercase codes", () => {
    expect(isSupportedCurrency("usd")).toBe(false);
  });
});

describe("getTargetCurrencies", () => {
  it("returns the two other currencies", () => {
    expect(getTargetCurrencies("EUR")).toEqual(["USD", "GBP"]);
    expect(getTargetCurrencies("GBP")).toEqual(["USD", "EUR"]);
  });
});
