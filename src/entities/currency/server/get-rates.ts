import "server-only";
import { z } from "zod";
import { AppError } from "@/shared/lib/app-error";
import {
  getTargetCurrencies,
  type ExchangeRates,
  type SupportedCurrency,
} from "@/entities/currency/model/currency";

const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest";
const RATES_TIMEOUT_MS = 10_000;

const frankfurterResponseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rates: z.record(z.string(), z.number().positive()),
});

export async function getRates(base: SupportedCurrency): Promise<ExchangeRates> {
  const targets = getTargetCurrencies(base);
  const url = `${FRANKFURTER_URL}?base=${base}&symbols=${targets.join(",")}`;

  let json: unknown;

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(RATES_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Frankfurter responded with ${response.status}`);
    }

    json = await response.json();
  } catch (error) {
    throw new AppError("RATES_FAILED", { cause: error });
  }

  const parsed = frankfurterResponseSchema.safeParse(json);

  if (!parsed.success) {
    throw new AppError("RATES_FAILED", { cause: parsed.error });
  }

  const rates = { [base]: 1 } as Record<SupportedCurrency, number>;

  for (const target of targets) {
    const rate = parsed.data.rates[target];

    if (rate === undefined) {
      throw new AppError("RATES_FAILED", {
        cause: new Error(`Frankfurter returned no ${target} rate`),
      });
    }

    rates[target] = rate;
  }

  return { base, date: parsed.data.date, rates };
}
