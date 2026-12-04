# currency-conversion Specification

## Purpose

Turns the invoice amounts from their source currency into the two other supported currencies
using current public exchange rates, so every value is shown in USD, EUR and GBP.

## Requirements

### Requirement: Supported currencies only
The app SHALL convert only invoices in USD, EUR or GBP. Any other detected currency SHALL be
an error that names the currency and the limitation. (F16)

#### Scenario: Unsupported currency
- **WHEN** the detected source currency is JPY
- **THEN** the app shows "This invoice is in JPY. Only USD, EUR and GBP are supported." and no table

#### Scenario: Supported currency
- **WHEN** the detected source currency is GBP
- **THEN** the app converts the amounts into USD and EUR

### Requirement: Live rates from Frankfurter
The app SHALL get rates from the public Frankfurter API for each parse, with the source
currency as base and the other two as targets. Rates SHALL NOT be hard-coded. The rate date
returned by Frankfurter SHALL be kept for display. (F12, F13)

#### Scenario: Rates fetched for a parse
- **WHEN** an invoice in EUR is parsed
- **THEN** the app requests EUR→USD and EUR→GBP rates from Frankfurter and keeps their date

#### Scenario: Rates service fails
- **WHEN** Frankfurter is unreachable or returns an invalid response
- **THEN** the app shows "Could not load exchange rates. Please try again." and no table

### Requirement: Conversion in code, source untouched
Each amount SHALL be converted with the fetched rate by the application, never by the model.
Source currency amounts SHALL be used exactly as extracted. All amounts SHALL be rounded to 2
decimals for display only, and an amount that rounds to zero SHALL show no minus sign. (F8, F12)

#### Scenario: Convert a line
- **GIVEN** an invoice in USD with a line of 100.00 and a USD→EUR rate of 0.9234
- **WHEN** the app converts the line
- **THEN** the EUR value shows 92.34 and the USD value shows 100.00

### Requirement: Converted total follows the invoice total
The converted total SHALL be the invoice total converted with the same rate, not a sum of
rounded converted lines. (F7, F8)

#### Scenario: Total row in three currencies
- **WHEN** an invoice with total 642.00 USD is converted
- **THEN** the total row shows 642.00 USD and the converted total in EUR and GBP
