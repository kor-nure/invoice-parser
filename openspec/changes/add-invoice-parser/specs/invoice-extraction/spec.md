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

### Requirement: Line items make up the total
Line items SHALL be the billed lines that make up the invoice total. When a line shows both a
net and a tax-inclusive amount, the tax-inclusive amount SHALL be used. Tax, shipping, fee or
discount rows shown only below the lines SHALL become line items of their own. Lines fully
cancelled by their own discount SHALL be left out. (F6, F7)

#### Scenario: Tax per line
- **WHEN** the invoice lists each line with a net value, VAT and a total amount
- **THEN** each line item uses the total amount, and the lines sum to the invoice total

#### Scenario: Tax as a summary row
- **WHEN** the invoice lists net lines and one "VAT 20%" row above the total
- **THEN** the net lines and a "VAT 20%" line item are returned, and they sum to the total

#### Scenario: Lines cancelled by discounts
- **WHEN** the invoice lists usage lines each cancelled by a matching discount, and one paid plan
- **THEN** only the paid plan is a line item, and it equals the total

### Requirement: Total as printed
The total SHALL be the final amount due printed on the invoice. When the line items do not
add up to it, the app SHALL still show both as printed and SHALL NOT change either. (F7)

#### Scenario: Lines do not add up
- **WHEN** the extracted lines sum to 100.00 and the invoice prints a total of 105.00
- **THEN** the app shows the lines as extracted and a total of 105.00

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
match, or the file has no line items or total, the app SHALL show an error instead of a
partial result. (F17)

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
