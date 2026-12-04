"use client";

import { useParseInvoice } from "@/features/parse-invoice/model/use-parse-invoice";
import { InvoiceResult } from "@/features/parse-invoice/ui/invoice-result";
import { UploadDropzone } from "@/features/parse-invoice/ui/upload-dropzone";

export function InvoiceParser() {
  const { state, parse } = useParseInvoice();

  return (
    <div className="flex flex-col gap-8">
      <UploadDropzone isLoading={state.status === "loading"} onFile={parse} />
      {state.status === "error" && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          {state.message}
        </p>
      )}
      {state.status === "success" && <InvoiceResult invoice={state.invoice} />}
    </div>
  );
}
