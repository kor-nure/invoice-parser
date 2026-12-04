import type {
  ExchangeRates,
  SupportedCurrency,
} from "@/entities/currency/model/currency";

export type AmountInAllCurrencies = Record<SupportedCurrency, number>;

export function convertAmount(
  amount: number,
  { rates }: ExchangeRates,
): AmountInAllCurrencies {
  return {
    USD: amount * rates.USD,
    EUR: amount * rates.EUR,
    GBP: amount * rates.GBP,
  };
}
