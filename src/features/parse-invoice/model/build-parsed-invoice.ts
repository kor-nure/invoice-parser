import { convertAmount } from "@/entities/currency/model/convert";
import type { ExchangeRates } from "@/entities/currency/model/currency";
import type { BilledLineItem } from "@/features/parse-invoice/model/resolve-billed-invoice";
import type { ParsedInvoice } from "@/features/parse-invoice/model/types";

type BuildInput = {
  lineItems: BilledLineItem[];
  total: number;
  totalIsCalculated: boolean;
  exchangeRates: ExchangeRates;
};

export function buildParsedInvoice({
  lineItems,
  total,
  totalIsCalculated,
  exchangeRates,
}: BuildInput): ParsedInvoice {
  return {
    sourceCurrency: exchangeRates.base,
    lines: lineItems.map(({ description, amount }) => ({
      description,
      amounts: convertAmount(amount, exchangeRates),
    })),
    total: convertAmount(total, exchangeRates),
    totalIsCalculated,
    ratesDate: exchangeRates.date,
  };
}
