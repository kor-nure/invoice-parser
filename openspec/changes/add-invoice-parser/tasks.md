# Tasks

## 1. Setup

- [x] 1.1 Install `@anthropic-ai/sdk`, `zod`, `server-only`; dev: `vitest`. Add `test` script (`vitest run`). Verify `npm install` succeeds and `npm test` runs (no tests yet is OK).
- [x] 1.2 Create the FSD-lite folders from design §9 and remove the starter page content and assets. Verify `npm run build` passes.

## 2. Shared: errors, env, file checks

- [x] 2.1 `shared/lib/app-error.ts`: `AppError` with codes, user messages and HTTP status from design §7 (messages exactly as in the specs). Verify with unit tests: each code maps to its message and status.
- [x] 2.2 `shared/config/env.ts` (server-only): read and Zod-validate `ANTHROPIC_API_KEY`; missing key → `INTERNAL` error, key never logged. Verify `tsc --noEmit` passes.
- [x] 2.3 `shared/lib/validate-pdf.ts`: size ≤ 10 MB, non-empty, `%PDF-` signature (F1, F4). Verify unit tests: valid PDF bytes, empty, too large, PNG bytes named `.pdf`.

## 3. Currency conversion (spec: currency-conversion)

- [x] 3.1 `entities/currency/model/currency.ts`: supported list `USD | EUR | GBP` and a guard; unsupported → `CURRENCY_UNSUPPORTED` naming the code (F16). Verify unit tests for GBP (ok) and JPY (error message).
- [x] 3.2 `entities/currency/server/get-rates.ts`: fetch Frankfurter `latest?base=&symbols=`, Zod-validate, return rates and date; network or bad response → `RATES_FAILED` (F12, F13). Verify with a one-off run against the live API (EUR base returns USD and GBP and a date).
- [x] 3.3 `entities/currency/model/convert.ts`: convert line amounts and the total separately, source amounts untouched (F8, F12). Verify unit tests: 100 USD × 0.9234 → 92.34 EUR; total converted from the invoice total, not a sum.
- [x] 3.4 `entities/currency/lib/format-money.ts`: `$1,234.50`, `1.234,50 €`, `£1,234.50` via `Intl.NumberFormat`. Verify unit tests for all three.

## 4. Invoice extraction (spec: invoice-extraction)

- [x] 4.1 `entities/invoice/model/schema.ts`: Zod schema for model output (design §3), a normalizer that turns a currency not matching `^[A-Z]{3}$` into `null` (the API response type is in `features/parse-invoice/model/types.ts`, see design §9). Verify unit tests: "EUR" stays, "DOLLAR" and "us$" become `null`.
- [x] 4.2 `entities/invoice/server/extract-invoice.ts`: `messages.parse()` with `claude-sonnet-5-5`, effort `low`, client `timeout: 60_000` and `maxRetries: 1`, PDF as base64 `document` block, system prompt with the rules from design §5; handle `refusal`, timeout and null `parsed_output`; map SDK errors (design §7) (F3, F5, F11, F15). Verify by reading sample 03 once from a small script: EUR, 3 lines, total 19572.

## 5. Parse flow and API (feature: parse-invoice)

- [x] 5.1 `features/parse-invoice/server/parse-invoice.ts`: validate → extract → currency checks (unknown, unsupported, no line items) → rates → convert → result. Verify `tsc --noEmit` passes.
- [x] 5.2 `app/api/parse/route.ts`: read `multipart/form-data`, call the feature, map `AppError` to `{ error: { code, message } }` + status; unknown errors → `INTERNAL`, logged without the key (F17). Verify with `curl`: a PNG renamed `.pdf` → 400 "Only PDF files are supported."; a >10 MB file → 413; no file → 400.

## 6. UI (specs: invoice-upload, invoice-display)

- [x] 6.1 `features/parse-invoice/model/use-parse-invoice.ts`: state `idle | loading | success | error`, client file checks, ignore drops while loading, network failure → network message (F1–F4, F17). Verify `tsc --noEmit` passes.
- [x] 6.2 `features/parse-invoice/ui/upload-dropzone.tsx`: drag-and-drop + click-to-pick (`accept="application/pdf"`), states the 10 MB limit, loading indicator (F2, F3). Verify in the running app that the drop zone and picker open and the loading state shows.
- [x] 6.3 `features/parse-invoice/ui/invoice-table.tsx`: Description + USD/EUR/GBP columns, line rows, total row, source column highlighted (F6–F8, F10). Verify in the running app with a parsed invoice.
- [x] 6.4 Page `app/page.tsx`: title, dropzone, "Invoice currency: X" badge, "Live exchange rates · Frankfurter · <date>" badge, source-column note, error message area; a new upload replaces the old result (F9, F14, F15–F17). Verify `npm run lint`, `tsc --noEmit` and `npm run build` pass.

## 7. Documentation

- [x] 7.1 README: prerequisites, install, `.env.local` setup, run, test; architecture and decisions (design §1–§10 in short); known limitations, including that Frankfurter serves ECB daily reference rates (the "Live" badge shows their date) and that lines are shown as printed even when they do not add up to the total; how AI was used (OpenSpec steps). Verify the commands in the README run as written on a clean `npm install`.

## 8. Integration check (developer, manual)

- [x] 8.1 Developer tests the running app: sample 01 (scanned, USD, total 642.00), 02 (USD, Pro Plan 25.00), 03 (EUR, 3 lines, total 19.572,00), 04 (currency error), a non-PDF, a >10 MB file. Differences from the reference go to README known limitations.

## 9. Fixes from the first manual test (samples 01 and 02)

Sample 01 (scanned, blank rows, empty balance due) returned "no line items"; sample 02 left out
usage items cancelled by their own discounts. Specs, design §5–§6 and the README were revised first.

- [x] 9.1 `entities/invoice/server/extract-invoice.ts` and `entities/invoice/model/schema.ts`: update the system prompt and the field descriptions to the new rules (items as printed; no breakdown, discount, subtotal or zero rows; total null when not printed, never calculated by the model). Verify `npm run typecheck` passes and the prompt matches design §5.
- [x] 9.2 `features/parse-invoice/model/resolve-billed-invoice.ts` (first named `resolve-total.ts`): drop zero-amount lines and resolve the total (printed non-zero total kept; otherwise the sum of the lines rounded to 2 decimals, flagged as calculated). Verify unit tests: 12+46+1+220+363 with null total → 642 calculated; zero total → 642 calculated; printed 105 over lines summing 100 → 105 not calculated; all-zero lines → no lines left.
- [x] 9.3 `parse-invoice.ts`, `build-parsed-invoice.ts` and `types.ts`: use `resolve-billed-invoice`, add `totalIsCalculated` to the result, raise `NO_LINE_ITEMS` when no lines are left. Verify unit tests for `buildParsedInvoice` carry the flag and `npm run typecheck` passes.
- [x] 9.4 `invoice-result.tsx`: show "The invoice shows no total, so the total is the sum of the line items." only when `totalIsCalculated`. Verify in the running app with a mocked result (note shown, and absent with a printed total).
- [x] 9.5 README: update known limitations (items as printed, calculated total). Verify `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass.
- [x] 9.6 Developer re-tests samples 01 (5 items, total 642.00, calculated), 02 (all billed items, total 25.00), 03 and 04 in the running app. Differences go to README known limitations.

## 10. Items with their own discount rows, and billing periods (sample 02)

Listing usage items before their discounts made the rows add up to more than the total, and
showing them after discounts hid every item but Pro Plan. Each item now keeps its printed
amount, followed by its own discount row; descriptions include the printed billing period.

- [x] 10.1 `schema.ts` and the system prompt: add `discount` per line item (sum of the item's own discount rows, 0 when none); the model returns it without subtracting. Verify `npm run typecheck` passes.
- [x] 10.2 `resolve-billed-invoice.ts`: each item at its printed amount followed by "Discount: <item>" at the negative discount; drop zero rows. Verify unit tests: usage item 0.02 with -0.02 and plan 25 → three rows adding up to 25; a positive discount value becomes a negative row.
- [x] 10.3 System prompt and schema: description includes a billing period printed with the item, as "Name (period)". Verify `npm run typecheck` passes.
- [x] 10.4 README known limitations and `data/TICKET.md` expected result for sample 02. Verify lint, typecheck, tests and build pass.
- [x] 10.5 Developer re-tests sample 02 (items with discount rows and periods, total 25.00) and 01, 03, 04 for regressions.

## 11. Code review fixes

A fresh reviewer agent read the diff against the specs.

- [x] 11.1 Drop zone: keep drag handlers active while loading, so a second drop is ignored instead of opening the PDF in the tab. Verify in the running app.
- [x] 11.2 `format-money.ts`: `signDisplay: "negative"`, so an amount rounding to zero never shows "-$0.00". Verify unit test.
- [x] 11.3 `resolve-billed-invoice.ts`: drop zero items before adding discount rows, so no orphan "Discount:" row remains. Verify unit test.
- [x] 11.4 Route: refuse a `Content-Length` far over 10 MB before reading the body. Verify with `curl` (413).
- [x] 11.5 Specs: zero total always counts as no total; all amounts rounded to 2 decimals for display. Design §7, §8, §10 and README error table updated. Verify `openspec validate --strict`.
- [x] 11.6 Cleanup: typed error parsing in the client hook, one unused export removed. Verify lint, typecheck, tests and build pass.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` and check README still matches the specs.
- Commit.
