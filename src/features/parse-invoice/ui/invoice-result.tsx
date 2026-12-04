import { InvoiceTable } from "@/features/parse-invoice/ui/invoice-table";
import type { ParsedInvoice } from "@/features/parse-invoice/model/types";

type InvoiceResultProps = {
  invoice: ParsedInvoice;
};

function formatRatesDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function InvoiceResult({ invoice }: InvoiceResultProps) {
  return (
    <section aria-labelledby="parsed-invoice-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="parsed-invoice-title" className="text-xl font-semibold">
          Parsed invoice
        </h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-950 dark:bg-amber-950/50 dark:text-amber-100">
          Invoice currency: {invoice.sourceCurrency}
        </span>
        <span className="flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
          Live exchange rates · Frankfurter · {formatRatesDate(invoice.ratesDate)}
        </span>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Converted amounts use live rates from{" "}
        <a
          href="https://frankfurter.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          Frankfurter
        </a>
        . The highlighted column holds the amounts from the invoice.
      </p>
      <InvoiceTable invoice={invoice} />
      {invoice.totalIsCalculated && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          The invoice shows no total, so the total is the sum of the line items.
        </p>
      )}
    </section>
  );
}
