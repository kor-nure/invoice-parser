import { formatMoney } from "@/entities/currency/lib/format-money";
import {
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/entities/currency/model/currency";
import type { ParsedInvoice } from "@/features/parse-invoice/model/types";

type InvoiceTableProps = {
  invoice: ParsedInvoice;
};

const SOURCE_CELL = "bg-amber-100 text-amber-950 dark:bg-amber-950/50 dark:text-amber-100";

export function InvoiceTable({ invoice }: InvoiceTableProps) {
  const { sourceCurrency, lines, total } = invoice;

  function cellClass(currency: SupportedCurrency, extra: string): string {
    const base = `px-4 py-3 text-right tabular-nums ${extra}`;

    return currency === sourceCurrency ? `${base} ${SOURCE_CELL}` : base;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">
          Invoice line items in USD, EUR and GBP. The {sourceCurrency} column holds the
          amounts printed on the invoice.
        </caption>
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800">
            <th scope="col" className="px-4 py-3 text-left font-medium text-zinc-600 dark:text-zinc-400">
              Description
            </th>
            {SUPPORTED_CURRENCIES.map((currency) => (
              <th
                key={currency}
                scope="col"
                className={cellClass(currency, "font-semibold")}
              >
                <span className="block">{currency}</span>
                <span className="block text-xs font-normal opacity-70">
                  {currency === sourceCurrency ? "from invoice" : "converted"}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr
              key={`${index}-${line.description}`}
              className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-900"
            >
              <th scope="row" className="px-4 py-3 text-left font-normal">
                {line.description}
              </th>
              {SUPPORTED_CURRENCIES.map((currency) => (
                <td key={currency} className={cellClass(currency, "")}>
                  {formatMoney(line.amounts[currency], currency)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-zinc-300 dark:border-zinc-700">
            <th scope="row" className="px-4 py-3 text-left font-semibold">
              Total
            </th>
            {SUPPORTED_CURRENCIES.map((currency) => (
              <td key={currency} className={cellClass(currency, "font-semibold")}>
                {formatMoney(total[currency], currency)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
