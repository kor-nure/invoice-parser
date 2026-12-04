import "server-only";
import { assertSupportedCurrency } from "@/entities/currency/model/currency";
import { getRates } from "@/entities/currency/server/get-rates";
import { extractInvoice } from "@/entities/invoice/server/extract-invoice";
import { buildParsedInvoice } from "@/features/parse-invoice/model/build-parsed-invoice";
import { resolveBilledInvoice } from "@/features/parse-invoice/model/resolve-billed-invoice";
import type { ParsedInvoice } from "@/features/parse-invoice/model/types";
import { AppError } from "@/shared/lib/app-error";
import { assertValidPdf } from "@/shared/lib/validate-pdf";

export async function parseInvoice(pdf: Uint8Array): Promise<ParsedInvoice> {
  assertValidPdf(pdf);

  const extracted = await extractInvoice(pdf);
  const { lineItems, total, totalIsCalculated } = resolveBilledInvoice(extracted);

  if (lineItems.length === 0) {
    throw new AppError("NO_LINE_ITEMS");
  }

  if (extracted.currency === null) {
    throw new AppError("CURRENCY_UNKNOWN");
  }

  const sourceCurrency = assertSupportedCurrency(extracted.currency);
  const exchangeRates = await getRates(sourceCurrency);

  return buildParsedInvoice({ lineItems, total, totalIsCalculated, exchangeRates });
}
