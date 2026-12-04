# Proposal

## Why

The brief asks for a small tool: upload one PDF invoice and see its line items and total in
USD, EUR and GBP. The app is empty today (Next.js starter only), so this change builds the
whole flow at once. Each part alone gives no value to the user.

## What Changes

- Add an upload area on the home page: drag-and-drop or file picker, PDF only, max 10 MB,
  loading state while the server works (F1–F4).
- Add `POST /api/parse`: it checks the file, sends the PDF to Claude, gets back line items,
  total and source currency as structured data, and validates them with Zod (F5, F11).
- When the currency is missing or unclear, the model returns `null` and the API returns an
  error. The app never guesses (F15).
- Fetch live rates from Frankfurter and convert every amount into the two other currencies
  in code. Source amounts stay exactly as on the invoice (F12, F13).
- Reject a detected currency that is not USD, EUR or GBP with a clear error (F16).
- Show the result under the upload area: a table with one row per line item and a total row,
  columns for USD, EUR and GBP, the source column marked, the detected currency named, and a
  note that rates are live with their date (F6–F10, F14).
- Map every failure (unreadable PDF, model error, rates error, network error) to a typed
  error with a clear user message (F17).

Covers F1–F17.

Out of scope: user accounts, persistence, batch upload, formats other than PDF, currencies
other than USD/EUR/GBP, deployment, editing parsed results, invoice metadata (number, dates,
parties) beyond what the brief asks.

## Capabilities

### New Capabilities

- `invoice-upload`: accept one PDF file from the user, reject other input, enforce the size
  limit, show progress (F1–F4).
- `invoice-extraction`: read the PDF with Claude and return line items, total and source
  currency (or `null`) as validated data (F5, F11, F15).
- `currency-conversion`: fetch current rates from Frankfurter, check the source currency is
  supported, convert amounts into the other two currencies (F12, F13, F16).
- `invoice-display`: show the parsed invoice in three currencies, mark source vs converted
  values, show the live-rates note and all user-facing errors (F6–F10, F14, F17).

### Modified Capabilities

None. There are no existing specs.

## Impact

- New code under `src/` (FSD-lite: `app/`, `features/`, `entities/`, `shared/`), replacing
  the starter page.
- New API route `POST /api/parse`.
- New dependencies: `@anthropic-ai/sdk`, `zod`, `server-only`; a test runner for the pure
  logic.
- New env var `ANTHROPIC_API_KEY` (already in `.env.example`), read only on the server.
- External services: Anthropic API, Frankfurter API.
