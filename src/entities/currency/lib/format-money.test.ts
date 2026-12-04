import { describe, expect, it } from "vitest";
import { formatMoney } from "./format-money";

const withPlainSpaces = (text: string) => text.replace(/ /g, " ");

describe("formatMoney", () => {
  it("formats USD as $1,234.50", () => {
    expect(formatMoney(1234.5, "USD")).toBe("$1,234.50");
  });

  it("formats EUR as 1.234,50 €", () => {
    expect(withPlainSpaces(formatMoney(1234.5, "EUR"))).toBe("1.234,50 €");
  });

  it("formats GBP as £1,234.50", () => {
    expect(formatMoney(1234.5, "GBP")).toBe("£1,234.50");
  });

  it("rounds to 2 decimals for display only", () => {
    expect(formatMoney(92.3399999, "USD")).toBe("$92.34");
  });

  it("formats large European amounts like the invoice prints them", () => {
    expect(withPlainSpaces(formatMoney(19572, "EUR"))).toBe("19.572,00 €");
  });

  it("formats negative amounts", () => {
    expect(formatMoney(-5, "USD")).toBe("-$5.00");
  });

  it("never shows a minus sign on an amount that rounds to zero", () => {
    expect(formatMoney(-0, "USD")).toBe("$0.00");
    expect(formatMoney(-0.001, "GBP")).toBe("£0.00");
  });
});
