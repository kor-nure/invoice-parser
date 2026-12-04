# Spec Delta

## Purpose

Turns an uploaded PDF invoice into structured data (line items, total, source currency) by
asking an AI model to read it, and refuses results the app cannot trust.

## ADDED Requirements

### Requirement: Extract invoice data with the AI model
The server SHALL send the PDF to the Anthropic model with the provided API key and get back
line items (description, amount), the invoice total and the source currency. This SHALL work
for PDFs with a text layer and for scanned PDFs. (F5)

#### Scenario: Text PDF
- **WHEN** the user uploads a PDF invoice with a text layer
- **THEN** the app gets its line items, total and currency

#### Scenario: Scanned PDF
- **WHEN** the user uploads a scanned PDF invoice with no text layer
- **THEN** the app gets its line items, total and currency

### Requirement: Amounts stay faithful to the invoice
Extracted amounts SHALL be the numbers printed on the invoice, in its source currency, as
plain decimal numbers. Number formats such as `19.572,00` SHALL be read correctly. The app
SHALL NOT adjust any amount. (F11)

#### Scenario: European number format
- **WHEN** the invoice prints `19.572,00 EUR`
- **THEN** the extracted amount is 19572.00 in EUR

### Requirement: Line items as printed
Line items SHALL be the billed items printed on the invoice, each with its printed amount. When
an item shows both a net and a tax-inclusive amount, the tax-inclusive amount SHALL be used.
Tax, shipping or fee rows shown only below the items SHALL become line items of their own.
Breakdown rows, subtotal rows and blank or zero rows SHALL NOT be line items. (F6, F7)

#### Scenario: Tax per line
- **WHEN** the invoice lists each line with a net value, VAT and a total amount
- **THEN** each line item uses the total amount, and the lines sum to the invoice total

#### Scenario: Tax as a summary row
- **WHEN** the invoice lists net lines and one "VAT 20%" row above the total
- **THEN** the net lines and a "VAT 20%" line item are returned, and they sum to the total

#### Scenario: Blank and zero rows
- **WHEN** the item table has blank rows with `0.00` after the real items
- **THEN** those rows are not line items

### Requirement: Item discounts as their own rows
A discount printed for an item SHALL follow that item as its own line, "Discount: <item>", with
a negative amount, so the rows add up. The item itself SHALL keep its printed amount. (F6, F7)

#### Scenario: Items with their own discounts
- **WHEN** a usage item is printed at 0.02 with its own discount row of -0.02, followed by a plan of 25.00
- **THEN** the lines are the item at 0.02, "Discount: <item>" at -0.02 and the plan at 25.00

### Requirement: Billing period in the description
When a billing period or date range is printed with an item, the description SHALL include it
as "<name> (<period>)". (F6)

#### Scenario: Billing period under the item
- **WHEN** "Pro Plan" is printed with "May 4 – Jun 3, 2026" under it
- **THEN** the description is "Pro Plan (May 4 – Jun 3, 2026)"

### Requirement: Total as printed, calculated when missing
The total SHALL be the final amount due printed on the invoice, even when the line items do
not add up to it. When the invoice prints no usable total (missing, blank, a dash, or zero
while the line items are not zero), the total SHALL be the sum of the line items, rounded to 2
decimals, and the result SHALL say that it was calculated. (F7)

#### Scenario: Lines do not add up
- **WHEN** the extracted lines sum to 100.00 and the invoice prints a total of 105.00
- **THEN** the app shows the lines as extracted and a total of 105.00, not calculated

#### Scenario: Invoice prints no total
- **WHEN** the lines are 12.00, 46.00, 1.00, 220.00 and 363.00 and the balance due is blank or a dash
- **THEN** the total is 642.00 and the result says it was calculated

#### Scenario: Invoice prints a zero total
- **WHEN** the lines sum to 642.00 and the invoice prints a total of 0.00
- **THEN** the total is 642.00 and the result says it was calculated

### Requirement: Detect the source currency without guessing
The source currency SHALL be a 3-letter ISO 4217 code taken from the invoice: an explicit
code, a symbol, or a currency name. A lone `$` SHALL mean USD unless the invoice names another
dollar currency. When nothing on the invoice states the currency, the result SHALL be
"unknown", never a guess from other clues such as the seller's country. (F11, F15)

#### Scenario: Explicit currency code
- **WHEN** the invoice shows amounts with `EUR`
- **THEN** the source currency is EUR

#### Scenario: Dollar sign only
- **WHEN** the invoice shows amounts with `$` and names no other dollar currency
- **THEN** the source currency is USD

#### Scenario: No currency on the invoice
- **WHEN** the invoice shows amounts with no symbol, code or currency name
- **THEN** the currency is unknown and the app shows "Could not identify the invoice currency."

#### Scenario: Model returns an invalid currency value
- **WHEN** the model returns a currency that is not a 3-letter uppercase code (e.g. "DOLLAR")
- **THEN** the currency is unknown and the app shows "Could not identify the invoice currency."

### Requirement: Refuse invalid or empty results
The server SHALL validate the model output against a fixed schema. When the output does not
match, or the file has no line items, the app SHALL show an error instead of a partial
result. (F17)

#### Scenario: Not an invoice
- **WHEN** the user uploads a PDF that is not an invoice
- **THEN** the app shows "We could not find invoice line items in this PDF."

#### Scenario: Unreadable PDF
- **WHEN** the PDF is damaged or encrypted and the model cannot read it
- **THEN** the app shows "We could not read this PDF. Try another file."

#### Scenario: Model service fails
- **WHEN** the Anthropic API returns an error
- **THEN** the app shows "Invoice reading failed. Please try again."

### Requirement: Bounded wait for the model
Each model attempt SHALL time out after 60 seconds, with at most one retry, so the loading
state ends within about 2 minutes. (F3, F17)

#### Scenario: Model too slow
- **WHEN** the model has not answered within the timeout and its retry
- **THEN** the app stops loading and shows "Invoice reading failed. Please try again."

### Requirement: API key stays on the server
The API key SHALL be read only on the server and SHALL NOT appear in any response, log or
browser bundle. (Brief: key kept out of the repository.)

#### Scenario: Browser never sees the key
- **WHEN** the user loads the page and parses an invoice
- **THEN** no response or client script contains the API key
