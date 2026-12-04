import { describe, expect, it } from "vitest";
import { resolveBilledInvoice } from "./resolve-billed-invoice";

const item = (description: string, amount: number, discount = 0) => ({
  description,
  amount,
  discount,
});

const SCANNED_LINES = [
  item("Item 1", 12),
  item("Item 2", 46),
  item("Some other thing", 1),
  item("Test", 220),
  item("Test Item", 363),
];

describe("resolveBilledInvoice", () => {
  it("calculates the total from the lines when the invoice prints none", () => {
    const result = resolveBilledInvoice({ lineItems: SCANNED_LINES, total: null });

    expect(result.total).toBe(642);
    expect(result.totalIsCalculated).toBe(true);
  });

  it("calculates the total when the invoice prints a zero total", () => {
    const result = resolveBilledInvoice({ lineItems: SCANNED_LINES, total: 0 });

    expect(result.total).toBe(642);
    expect(result.totalIsCalculated).toBe(true);
  });

  it("keeps a printed total that differs from the lines", () => {
    const result = resolveBilledInvoice({
      lineItems: [item("A", 60), item("B", 40)],
      total: 105,
    });

    expect(result.total).toBe(105);
    expect(result.totalIsCalculated).toBe(false);
  });

  it("lists each item and its own discount row, so the rows add up", () => {
    const result = resolveBilledInvoice({
      lineItems: [
        item("Cached Egress GB", 0.02, -0.02),
        item("Compute Hours", 9.68, -9.68),
        item("Pro Plan", 25),
      ],
      total: 25,
    });

    expect(result.lineItems).toEqual([
      { description: "Cached Egress GB", amount: 0.02 },
      { description: "Discount: Cached Egress GB", amount: -0.02 },
      { description: "Compute Hours", amount: 9.68 },
      { description: "Discount: Compute Hours", amount: -9.68 },
      { description: "Pro Plan", amount: 25 },
    ]);
    expect(result.total).toBe(25);
    expect(result.totalIsCalculated).toBe(false);
  });

  it("shows a positive discount value as a negative row", () => {
    const result = resolveBilledInvoice({ lineItems: [item("A", 10, 2.5)], total: 7.5 });

    expect(result.lineItems[1]).toEqual({ description: "Discount: A", amount: -2.5 });
  });

  it("drops a zero item together with its discount, leaving no orphan discount row", () => {
    const result = resolveBilledInvoice({
      lineItems: [item("Free item", 0, -5), item("Plan", 25)],
      total: 25,
    });

    expect(result.lineItems).toEqual([{ description: "Plan", amount: 25 }]);
  });

  it("keeps amounts without a discount exactly as printed", () => {
    const result = resolveBilledInvoice({ lineItems: [item("A", 0.00002919)], total: 1 });

    expect(result.lineItems[0].amount).toBe(0.00002919);
  });

  it("drops blank rows with a zero amount", () => {
    const result = resolveBilledInvoice({
      lineItems: [...SCANNED_LINES, item("", 0), item("", 0)],
      total: null,
    });

    expect(result.lineItems).toHaveLength(5);
    expect(result.total).toBe(642);
  });

  it("rounds a calculated total to cents", () => {
    const result = resolveBilledInvoice({
      lineItems: [item("A", 0.1), item("B", 0.2)],
      total: null,
    });

    expect(result.total).toBe(0.3);
  });

  it("leaves no lines when every row is zero", () => {
    const result = resolveBilledInvoice({ lineItems: [item("", 0)], total: null });

    expect(result.lineItems).toEqual([]);
  });
});
