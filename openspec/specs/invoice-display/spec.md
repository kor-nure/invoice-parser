# invoice-display Specification

## Purpose

Shows the parsed invoice under the upload area in USD, EUR and GBP, makes clear which values
come from the invoice and which are converted, and shows every error in plain words.

## Requirements

### Requirement: Results table
After a successful parse, the app SHALL show a table under the upload area with a
Description column and one column each for USD, EUR and GBP. Each line item SHALL be one row,
and the last row SHALL be the total. (F6, F7, F8)

#### Scenario: Show a parsed invoice
- **WHEN** an invoice with 3 line items is parsed
- **THEN** the table shows 3 line rows and a Total row, each with values in USD, EUR and GBP

### Requirement: Source currency is visible
The app SHALL name the detected source currency above the table (for example "Invoice
currency: EUR"). (F9)

#### Scenario: Detected currency label
- **WHEN** an invoice in EUR is parsed
- **THEN** the app shows "Invoice currency: EUR"

### Requirement: Source values are marked
The source currency column SHALL look different from the converted columns, and a short note
SHALL say that the marked column holds the amounts from the invoice and the others are
converted. (F10)

#### Scenario: Source column highlighted
- **WHEN** an invoice in USD is parsed
- **THEN** the USD column is highlighted and the note explains that it holds the invoice amounts

### Requirement: Live rates are indicated
The app SHALL show that the converted values use live rates, naming Frankfurter and the rate
date. The date SHALL be the one Frankfurter returns, since its rates are daily reference rates.
(F14)

#### Scenario: Live-rates note
- **WHEN** an invoice is parsed
- **THEN** the app shows "Live exchange rates · Frankfurter · <rate date>"

### Requirement: Calculated total is explained
When the total was calculated from the line items because the invoice prints none, the app
SHALL say so under the table. (F7, F10)

#### Scenario: Calculated total note
- **WHEN** the parsed result says its total was calculated
- **THEN** the app shows "The invoice shows no total, so the total is the sum of the line items."

#### Scenario: Printed total
- **WHEN** the total is the one printed on the invoice
- **THEN** no such note is shown

### Requirement: Money format per currency
Amounts SHALL be shown with their currency symbol and 2 decimals: `$1,234.56`, `1.234,56 €`,
`£1,234.56`. (F8)

#### Scenario: Format each currency
- **WHEN** a line converts to 1234.5 in each currency
- **THEN** the row shows `$1,234.50`, `1.234,50 €` and `£1,234.50`

### Requirement: Errors are shown in place of results
Every failure SHALL show one clear message under the upload area and no table. Errors from
the server SHALL use the messages defined in the other specs. A request that cannot reach the
server SHALL show a network message. (F15, F16, F17)

#### Scenario: Network failure
- **WHEN** the browser cannot reach the server
- **THEN** the app shows "Network error. Check your connection and try again."

#### Scenario: Unexpected server failure
- **WHEN** the server fails for a reason with no specific message
- **THEN** the app shows "Something went wrong. Please try again."
