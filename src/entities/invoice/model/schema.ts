import { z } from "zod";

export const extractedInvoiceSchema = z.object({
  currency: z
    .string()
    .nullable()
    .describe(
      "ISO 4217 code taken from a currency code, symbol or name printed on the invoice, or null when the invoice does not state it",
    ),
  currencyEvidence: z
    .string()
    .describe("Short quote from the invoice that shows the currency, or empty"),
  lineItems: z.array(
    z.object({
      description: z
        .string()
        .describe(
          'Item name as printed, plus a billing period printed with it in parentheses, e.g. "Pro Plan (May 4 – Jun 3, 2026)"',
        ),
      amount: z
        .number()
        .describe(
          "Amount printed for this item, in the invoice currency, as a plain number",
        ),
      discount: z
        .number()
        .describe(
          "Sum of the discount rows printed for this item, as a negative number, or 0 when it has none",
        ),
    }),
  ),
  total: z
    .number()
    .nullable()
    .describe(
      "Final amount due as printed on the invoice. Null when the invoice shows none, or only a blank, a dash or zero",
    ),
});

export type ExtractedInvoice = z.infer<typeof extractedInvoiceSchema>;

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function normalizeCurrency(value: string | null): string | null {
  if (value === null || !CURRENCY_CODE_PATTERN.test(value)) {
    return null;
  }

  return value;
}
