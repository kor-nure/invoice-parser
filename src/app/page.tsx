import { InvoiceParser } from "@/features/parse-invoice/ui/invoice-parser";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-10 sm:py-14">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Invoice Parser</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Drop a PDF invoice to extract its line items and see every price in USD,
          EUR and GBP.
        </p>
      </header>
      <InvoiceParser />
    </main>
  );
}
