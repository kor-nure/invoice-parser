# Invoice Parser

Upload a PDF invoice and see its line items and total in **USD, EUR and GBP**. Claude reads the
PDF, the app detects the invoice currency, and the other two currencies are filled in with
current exchange rates from [Frankfurter](https://frankfurter.dev). The column with the
amounts printed on the invoice is highlighted; the rest are marked as converted.

Built as a take-home assignment with Next.js, TypeScript and AI-assisted, spec-driven development.

## Prerequisites

- Node.js 20.19 or newer (developed on Node 24) and npm
- An Anthropic API key

## Setup

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and set your key:

```
ANTHROPIC_API_KEY=your-key-here
```

`.env.local` is ignored by git. The key is read only on the server and is never sent to the browser.
Without it, every upload fails with "Something went wrong" and the server logs the reason.

```bash
npm run dev
```

Open http://localhost:3000 and drop a PDF invoice on the page.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Vitest) |

## How it works

```
Browser                      POST /api/parse (multipart)                      Server
  │  check type + size         ───────────────────────────►   check file (size, %PDF- signature)
  │                                                           Claude reads the PDF → structured data
  │                                                           checks: lines? currency known? supported?
  │                                                           Frankfurter rates → convert in code
  │  table with USD / EUR / GBP ◄───────────────────────────  JSON result, or { error: { code, message } }
```

1. The browser checks the file (PDF only, up to 10 MB) and posts it to `POST /api/parse`.
2. The server checks the file again, including its content, not only its name or type.
3. The PDF is sent to Claude as a document. Claude returns line items, the total and the
   currency as JSON that matches a Zod schema.
4. Plain code checks the result: each item's own discount becomes a row after it, zero rows
   are dropped; no lines → error; no currency → error; currency other than USD, EUR or GBP →
   error. When the invoice prints no usable total, the total is the sum of the lines and the
   page says so.
5. Rates for the invoice currency are fetched from Frankfurter and every amount is converted
   in code. Source amounts are never changed. Values are rounded only when displayed.

## Architecture

Folders follow a small version of Feature-Sliced Design. A layer imports only from the layers
below it: `app → features → entities → shared`.

```
src/
  app/                          Next.js routing: page, layout, api/parse/route.ts (thin)
  features/parse-invoice/
    ui/                         upload-dropzone, invoice-table, invoice-result, invoice-parser
    model/                      use-parse-invoice (state), check-pdf-file, resolve-billed-invoice,
                                build-parsed-invoice, types
    server/                     parse-invoice: the whole flow, in order
  entities/
    invoice/
      model/                    schema of the model output (Zod), currency normalizer
      server/                   extract-invoice: the Claude call and the prompt
    currency/
      model/                    supported currencies, convert
      server/                   get-rates: Frankfurter client
      lib/                      format-money
  shared/                       app-error (typed errors), validate-pdf, env
```

Files in `server/` folders import `server-only`, so they cannot end up in the browser bundle.

## Design decisions

- **The model only reads the invoice. Code does everything else.** Claude extracts lines, total
  and currency. Currency checks, conversion, rounding and formatting are plain functions, so
  they are exact and unit-tested, and the model cannot invent a rate.
- **The PDF goes straight to Claude as a document.** Claude reads text and page images, so
  scanned invoices work without an OCR step.
- **Structured output with a Zod schema** (`messages.parse` + `zodOutputFormat`) instead of
  parsing free text. The currency is `null` when the invoice does not state it, and a value
  that is not a 3-letter code is treated the same way. The app never guesses (see limitations).
- **`claude-sonnet-5-5`, effort `low`.** Reading an invoice is extraction, not deep reasoning,
  and the user waits for the answer. The model name is one constant in
  `entities/invoice/server/extract-invoice.ts`.
- **Anthropic SDK directly**, no agent or LLM framework: the app makes one call.
- **One route handler** (`POST /api/parse`) that takes `multipart/form-data`. It keeps the key
  on the server and is easy to test with `curl`.
- **Typed errors.** Every failure is an `AppError` with a code, an HTTP status and a user
  message. The route turns it into `{ error: { code, message } }`, so each case has one place
  that decides its message.
- **Time limits.** Each model attempt stops after 60 seconds with one retry. The rates request
  stops after 10 seconds.
- **Tests cover the pure logic** (errors, PDF check, conversion, formatting, schema, result
  building). The model and Frankfurter are checked by hand with real invoices; a mock would
  only test the mock.

### Errors the user can see

| Case | Message |
| --- | --- |
| Not a PDF | Only PDF files are supported. |
| Over 10 MB | The file is too large. The limit is 10 MB. |
| Empty or unreadable PDF | We could not read this PDF. Try another file. |
| No line items | We could not find invoice line items in this PDF. |
| Currency not stated | Could not identify the invoice currency. |
| Currency not USD, EUR or GBP | This invoice is in JPY. Only USD, EUR and GBP are supported. |
| Model fails or times out | Invoice reading failed. Please try again. |
| Rates service fails | Could not load exchange rates. Please try again. |
| Browser cannot reach the server | Network error. Check your connection and try again. |
| Anything else | Something went wrong. Please try again. |

## Known limitations

- **A lone `$` is read as USD** unless the invoice names another dollar currency. An invoice
  from a seller in another country that prints only `$` is still treated as USD. The currency
  is never inferred from the seller's country or address.
- **"Live" rates are Frankfurter's daily reference rates** (European Central Bank), not
  second-by-second quotes. The page shows the rate date; on weekends and holidays it is the
  last working day.
- **Items are shown as printed, with their own discounts.** Each item shows its printed amount
  and billing period; a discount printed for an item follows it as a "Discount: <item>" row, so
  the rows add up. Breakdown, subtotal and blank rows are not listed. A discount printed only
  for the whole invoice is not spread over the items, so the rows can then differ from the
  total, which is always the printed one.
- **A calculated total is not on the invoice.** If the invoice prints no usable total (blank,
  a dash or zero), the total is the sum of the line items and the page says so.
- **The model can misread an unusual layout.** There is no screen to correct the result.
- **Scope:** one invoice at a time, PDF only, up to 10 MB, three currencies. No accounts or storage.
- **Floating-point numbers** are used for amounts. They are display values, not stored or summed
  for payments.
- The sample invoices of the assignment are confidential and are not part of this repository.

## How AI was used

- **Tools:** Claude Code (Claude Opus 5.5 and Claude Sonnet 5.5) with
  [OpenSpec](https://github.com/Fission-AI/OpenSpec) for spec-driven development.
- **Workflow**, followed for the whole feature (and written down in `CLAUDE.md` for the agent):
  1. **Propose.** `/openspec-propose` produced the proposal, four capability specs, the design
     and the task list, now archived in `openspec/changes/archive/2026-12-04-add-invoice-parser/`. Opus.
  2. **Review the spec.** I checked the spec against the assignment requirement by requirement,
     and the gaps found were fixed before any code (lines that do not add up, a timeout on the
     model call, invalid currency values from the model).
  3. **Implement.** `/openspec-apply-change` worked through the tasks group by group, with
     tests next to the code they cover. Sonnet.
  4. **Self-test.** I tested the running app by hand with the sample invoices. It found
     wrong results on a scanned template with no printed total and on usage items cancelled by
     their own discounts. Each time I revised the specs first, then fixed the code
     (`add-invoice-parser`, groups 9 and 10).
  5. **Code review.** A fresh agent reviews the diff, then fixes are re-tested.
  6. **Archive.** `/openspec-archive-change` moves the specs into `openspec/specs/`, which then
     describe the current behavior of the app.
- **Opus for thinking, Sonnet for doing:** planning, spec review and code review ran on Opus;
  implementation on Sonnet.
- **What I did not delegate:** manual testing with the sample invoices and the decisions
  recorded under "Design decisions".
- The specs in `openspec/` are the requirements; this README explains the decisions; `CLAUDE.md`
  holds the rules the agent follows.
