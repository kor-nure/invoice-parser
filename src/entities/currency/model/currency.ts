import { createUnsupportedCurrencyError } from "@/shared/lib/app-error";

export const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP"] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export type ExchangeRates = {
  base: SupportedCurrency;
  date: string;
  rates: Record<SupportedCurrency, number>;
};

export function isSupportedCurrency(code: string): code is SupportedCurrency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(code);
}

export function assertSupportedCurrency(code: string): SupportedCurrency {
  if (!isSupportedCurrency(code)) {
    throw createUnsupportedCurrencyError(code);
  }

  return code;
}

export function getTargetCurrencies(source: SupportedCurrency): SupportedCurrency[] {
  return SUPPORTED_CURRENCIES.filter((currency) => currency !== source);
}
