# Design

## Context

The app is the Next.js 16 starter (App Router, React 19, Tailwind 4, TypeScript). There is no
code, no tests and no specs yet. See proposal.md for why; requirements are in the four specs.

Constraints that shape the approach:
- The API key must stay on the server, so all model calls run in a route handler.
- The brief is time-boxed (1–2 hours) and graded on architecture and AI use, so the design
  should be small, layered and easy to explain.
- Sample 01 is a scanned PDF with no text layer, so text extraction alone would not work.

## Goals / Non-Goals

**Goals:**
- One request from the browser per invoice; the server returns either a full result or one
  typed error.
- The model's job is limited to reading the PDF. Everything that must be exact (validation,
  currency checks, math, formatting) is plain, testable code.

**Non-Goals:**
- Streaming partial results to the browser.
- Caching rates or results between requests.
- Retrying with another model or prompt when extraction fails (the SDK's own retries on
  429/5xx are enough).

## Decisions

### 1. One route handler, `POST /api/parse`, taking `multipart/form-data`
The browser posts the file; the handler runs: validate file → extract → check currency →
fetch rates → convert → JSON response.
- *Why:* keeps the key server-side, is easy to test with `curl`, and the whole flow reads
  top to bottom in one place.
- *Alternative:* a Server Action. Rejected: harder to call from `curl`, and the 1 MB default
  body limit for actions would need raising.

### 2. PDF goes straight to Claude as a `document` block
The file is sent base64 as `{ type: "document", source: { type: "base64", media_type:
"application/pdf" } }`.
- *Why:* Claude reads both the text layer and page images, so scanned PDFs (sample 01) work
  with no OCR step.
- *Alternative:* `pdf-parse` + text prompt. Rejected: fails on scanned PDFs and loses layout.

### 3. Structured output with `client.messages.parse()` + `zodOutputFormat`
One Zod schema defines the model output: `{ currency: string | null, currencyEvidence:
string, lineItems: [{ description, amount, discount }], total: number | null }`, where
`discount` is the sum of the discount rows printed for that item (0 when none). The SDK
constrains the response to that schema and returns `parsed_output`; we still treat a `null` parse as an error. After
parsing, a currency that does not match `^[A-Z]{3}$` is treated as `null` (unknown), so a
loose value like "DOLLAR" never reaches the supported-currency check as a real code.
- *Why:* no free-text JSON parsing; the same schema gives the TypeScript type. Forced
  `tool_choice` is not available on current models, and structured outputs is the
  recommended replacement.
- `currencyEvidence` is a short quote of what the currency was read from. It makes the
  prompt honest ("cite it or return null") and helps debugging; it is not shown in the UI.

### 4. Model: `claude-sonnet-5-5`
- *Why:* invoice reading is extraction, not deep reasoning; Sonnet 5.5 handles PDFs and vision
  well, is faster (the user waits on it) and cheaper on a capped key. Effort `low`, since the
  task is simple and latency matters.
- *Alternative:* `claude-opus-5-5`. More capable, but slower and pricier for no visible gain
  here. Easy to switch: the model id is one constant.
- Refusal handling: check `stop_reason === "refusal"` and map it to the "Invoice reading
  failed" error. No server-side fallback model: it adds a beta header for a case that should
  not occur with invoices.
- Timeout: the client is created with `timeout: 60_000` and `maxRetries: 1`, so the worst
  wait stays around two minutes instead of the SDK default of 10 minutes per attempt. A
  timeout maps to `EXTRACTION_FAILED`.

### 5. Prompt rules for the hard cases
The system prompt states the rules from the extraction spec in plain words:
- amounts as plain numbers in the invoice's currency, whatever the printed format;
- line items are the billed items as printed, each with the amount printed against it and,
  separately, the discount rows printed for it; the model does not subtract them; the
  description includes a billing period printed with the item, as "Name (period)"; prefer
  tax-inclusive amounts; tax, shipping and fee rows shown only below the items become line
  items of their own; breakdown rows, subtotal rows and blank or zero rows are not line items;
- the total is the final amount due as printed; if the invoice shows none, or only a blank,
  a dash or zero, return null. The model never calculates it;
- currency only from a code, symbol or name on the invoice; a lone `$` is USD unless another
  dollar currency is named; otherwise `null` — never infer from the seller's country.
- *Why:* these are the exact traps in the sample invoices: usage items with their own
  discounts, a scanned template with blank rows and an empty balance due, a lone `$`, and a
  total with VAT.

### 6. Code does the rest
After extraction, plain functions:
1. Each item keeps its printed amount; a non-zero discount becomes its own row
   "Discount: <item>" with a negative amount right after it. Drop rows at zero (blank template
   rows); none left → `NO_LINE_ITEMS`.
2. `currency === null` → `CURRENCY_UNKNOWN`.
3. Not in `["USD","EUR","GBP"]` → `CURRENCY_UNSUPPORTED` (message names the code).
4. Resolve the total: a printed total that is not null and not zero is used as is; otherwise
   the total is the sum of the line items rounded to 2 decimals, and the result carries
   `totalIsCalculated: true`. The model is never asked to add numbers up, and a printed total
   is never replaced because it differs from the lines.
5. Fetch `https://api.frankfurter.dev/v1/latest?base=<src>&symbols=<other two>`, validate with
   Zod, keep `date`.
6. Convert: `amount * rate`, kept as full numbers; the total is converted directly from the
   invoice total. Rounding to 2 decimals happens only in formatting (`Intl.NumberFormat`).
- *Why:* deterministic, unit-testable, and the model can't invent rates or round wrongly.
- Floating point is fine here: amounts are display values, not stored or summed for money
  movement.

### 7. Typed errors, one mapping
A small `AppError` with a `code` (`INVALID_FILE_TYPE`, `FILE_TOO_LARGE`, `UNREADABLE_PDF`,
`NO_LINE_ITEMS`, `CURRENCY_UNKNOWN`, `CURRENCY_UNSUPPORTED`, `EXTRACTION_FAILED`,
`RATES_FAILED`, `INTERNAL`) and the user message from the specs. Services throw it; the route
maps it to `{ error: { code, message } }` with a status (400/413/422/502/500). Anthropic SDK
errors are mapped by type: a `BadRequestError` whose message mentions the PDF (`/pdf/i`) →
`UNREADABLE_PDF`; others → `EXTRACTION_FAILED`. The API has no separate error code for a bad
document, so this is a heuristic. A missing `ANTHROPIC_API_KEY` → `INTERNAL`. The browser maps fetch failures to the network message.
- *Why:* every failure in F15–F17 has exactly one place that decides its message.

### 8. File checks on both sides
Browser: extension/type and size before upload (fast feedback). Server: a `Content-Length` far
over 10 MB is refused before the body is read; then size ≤ 10 MB, non-empty, first bytes `%PDF-`. The server check is the real one; the browser check is UX only.

### 9. Layout (FSD-lite, from CLAUDE.md)
```
src/app/page.tsx, layout.tsx, api/parse/route.ts
src/features/parse-invoice/{ui/{upload-dropzone,invoice-table,invoice-result,invoice-parser}.tsx, model/{use-parse-invoice,check-pdf-file,resolve-billed-invoice,build-parsed-invoice,types}.ts, server/parse-invoice.ts}
src/entities/invoice/{model/schema.ts, server/extract-invoice.ts}
src/entities/currency/{model/currency.ts, model/convert.ts, server/get-rates.ts, lib/format-money.ts}
src/shared/{lib/app-error.ts, lib/validate-pdf.ts, config/env.ts}
```
Files under `server/` import `server-only`. The API response type and the results table live in
the feature (`features/parse-invoice`), not in an entity: they combine invoice and currency data,
and entities must not import each other (layers only import from the layers below them).

### 10. Tests
Vitest for the pure code only: app errors, `validate-pdf`, currency, `convert`, `format-money`,
the model-output schema, `check-pdf-file`, `resolve-billed-invoice` and `build-parsed-invoice`. The
model call and Frankfurter are checked by hand with the sample PDFs (the brief's own
verification path; mocking the model would test the mock).

## Risks / Trade-offs

- [Model reads a number wrong or picks other lines than the reference demo] → strict schema,
  explicit prompt rules, manual check against all four samples; known differences go to the
  README as limitations.
- [Lone `$` rule is a judgment call (sample 02 seller is in Singapore)] → it matches the
  reference demo and is written in the spec and README; `currencyEvidence` shows the reason.
- [Frankfurter has no rate on weekends/holidays] → it returns the last working day's rates
  with that date, which we show; acceptable as "current".
- ["Live" overstates it: Frankfurter serves ECB daily reference rates, not live ticks] → the
  brief accepts "live/current" and the reference demo says "Live"; we keep the label, always
  show the rate date, and say this plainly in the README.
- [Lines may not add up to the total (e.g. a discount printed only for the whole invoice)] →
  shown as extracted, never adjusted (spec: Total as printed, calculated when missing).
- [The model may attach a discount row to the wrong item] → each discount is shown as its own
  row right after its item, so a mistake is visible; checked by hand with the sample invoices.
- [A calculated total is not on the invoice] → used only when the invoice prints no usable
  total, and the UI says so under the table.
- [Capped API key] → one call per upload, at most one retry, no calls in tests.
- [Large PDFs are slow] → 10 MB limit and a loading state; the brief accepts slow parses.
