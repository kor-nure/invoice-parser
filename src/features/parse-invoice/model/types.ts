import type { AmountInAllCurrencies } from "@/entities/currency/model/convert";
import type { SupportedCurrency } from "@/entities/currency/model/currency";
import type { AppErrorCode } from "@/shared/lib/app-error";

export type ParsedInvoiceLine = {
  description: string;
  amounts: AmountInAllCurrencies;
};

export type ParsedInvoice = {
  sourceCurrency: SupportedCurrency;
  lines: ParsedInvoiceLine[];
  total: AmountInAllCurrencies;
  totalIsCalculated: boolean;
  ratesDate: string;
};

export type ParseErrorBody = {
  error: { code: AppErrorCode; message: string };
};
