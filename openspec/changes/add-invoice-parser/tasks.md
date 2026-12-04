# Tasks

## 1. Setup

- [ ] 1.1 Install `@anthropic-ai/sdk`, `zod`, `server-only`; dev: `vitest`. Add `test` script (`vitest run`). Verify `npm install` succeeds and `npm test` runs (no tests yet is OK).
- [ ] 1.2 Create the FSD-lite folders from design §9 and remove the starter page content and assets. Verify `npm run build` passes.

## 2. Shared: errors, env, file checks

- [ ] 2.1 `shared/lib/app-error.ts`: `AppError` with codes, user messages and HTTP status from design §7 (messages exactly as in the specs). Verify with unit tests: each code maps to its message and status.
- [ ] 2.2 `shared/config/env.ts` (server-only): read and Zod-validate `ANTHROPIC_API_KEY`; missing key → `INTERNAL` error, key never logged. Verify `tsc --noEmit` passes.
- [ ] 2.3 `shared/lib/validate-pdf.ts`: size ≤ 10 MB, non-empty, `%PDF-` signature (F1, F4). Verify unit tests: valid PDF bytes, empty, too large, PNG bytes named `.pdf`.

## 3. Currency conversion (spec: currency-conversion)

- [ ] 3.1 `entities/currency/model/currency.ts`: supported list `USD | EUR | GBP` and a guard; unsupported → `CURRENCY_UNSUPPORTED` naming the code (F16). Verify unit tests for GBP (ok) and JPY (error message).
- [ ] 3.2 `entities/currency/server/get-rates.ts`: fetch Frankfurter `latest?base=&symbols=`, Zod-validate, return rates and date; network or bad response → `RATES_FAILED` (F12, F13). Verify with a one-off run against the live API (EUR base returns USD and GBP and a date).
- [ ] 3.3 `entities/currency/model/convert.ts`: convert line amounts and the total separately, source amounts untouched (F8, F12). Verify unit tests: 100 USD × 0.9234 → 92.34 EUR; total converted from the invoice total, not a sum.
- [ ] 3.4 `entities/currency/lib/format-money.ts`: `$1,234.50`, `1.234,50 €`, `£1,234.50` via `Intl.NumberFormat`. Verify unit tests for all three.

## 4. Invoice extraction (spec: invoice-extraction)

- [ ] 4.1 `entities/invoice/model/schema.ts`: Zod schema for model output (design §3), a normalizer that turns a currency not matching `^[A-Z]{3}$` into `null`, and the API response type. Verify unit tests: "EUR" stays, "DOLLAR" and "us$" become `null`.
- [ ] 4.2 `entities/invoice/server/extract-invoice.ts`: `messages.parse()` with `claude-sonnet-5-5`, effort `low`, client `timeout: 60_000` and `maxRetries: 1`, PDF as base64 `document` block, system prompt with the rules from design §5; handle `refusal`, timeout and null `parsed_output`; map SDK errors (design §7) (F3, F5, F11, F15). Verify by reading sample 03 once from a small script: EUR, 3 lines, total 19572.

## 5. Parse flow and API (feature: parse-invoice)

- [ ] 5.1 `features/parse-invoice/server/parse-invoice.ts`: validate → extract → currency checks (unknown, unsupported, no line items) → rates → convert → result. Verify `tsc --noEmit` passes.
- [ ] 5.2 `app/api/parse/route.ts`: read `multipart/form-data`, call the feature, map `AppError` to `{ error: { code, message } }` + status; unknown errors → `INTERNAL`, logged without the key (F17). Verify with `curl`: a PNG renamed `.pdf` → 400 "Only PDF files are supported."; a >10 MB file → 413; no file → 400.

## 6. UI (specs: invoice-upload, invoice-display)

- [ ] 6.1 `features/parse-invoice/model/use-parse-invoice.ts`: state `idle | loading | success | error`, client file checks, ignore drops while loading, network failure → network message (F1–F4, F17). Verify `tsc --noEmit` passes.
- [ ] 6.2 `features/parse-invoice/ui/upload-dropzone.tsx`: drag-and-drop + click-to-pick (`accept="application/pdf"`), states the 10 MB limit, loading indicator (F2, F3). Verify in the running app that the drop zone and picker open and the loading state shows.
- [ ] 6.3 `entities/invoice/ui/invoice-table.tsx`: Description + USD/EUR/GBP columns, line rows, total row, source column highlighted (F6–F8, F10). Verify in the running app with a parsed invoice.
- [ ] 6.4 Page `app/page.tsx`: title, dropzone, "Invoice currency: X" badge, "Live exchange rates · Frankfurter · <date>" badge, source-column note, error message area; a new upload replaces the old result (F9, F14, F15–F17). Verify `npm run lint`, `tsc --noEmit` and `npm run build` pass.

## 7. Documentation

- [ ] 7.1 README: prerequisites, install, `.env.local` setup, run, test; architecture and decisions (design §1–§10 in short); known limitations, including that Frankfurter serves ECB daily reference rates (the "Live" badge shows their date) and that lines are shown as printed even when they do not add up to the total; how AI was used (OpenSpec steps). Verify the commands in the README run as written on a clean `npm install`.

## 8. Integration check (developer, manual)

- [ ] 8.1 Developer tests the running app: sample 01 (scanned, USD, total 642.00), 02 (USD, Pro Plan 25.00), 03 (EUR, 3 lines, total 19.572,00), 04 (currency error), a non-PDF, a >10 MB file. Differences from the reference go to README known limitations.

## Workflow follow-up

- Code review of the diff by a fresh agent; fix and re-test.
- Archive the change with `/openspec-archive-change` and check README still matches the specs.
- Commit.
