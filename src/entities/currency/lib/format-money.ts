import type { SupportedCurrency } from "@/entities/currency/model/currency";

const LOCALE_BY_CURRENCY: Record<SupportedCurrency, string> = {
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
};

const formatters = new Map<SupportedCurrency, Intl.NumberFormat>();

function getFormatter(currency: SupportedCurrency): Intl.NumberFormat {
  let formatter = formatters.get(currency);

  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE_BY_CURRENCY[currency], {
      style: "currency",
      currency,
      signDisplay: "negative",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }

  return formatter;
}

export function formatMoney(amount: number, currency: SupportedCurrency): string {
  return getFormatter(currency).format(amount);
}
