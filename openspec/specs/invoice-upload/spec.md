# invoice-upload Specification

## Purpose

Lets the user give the app one PDF invoice to parse, and refuses any input the app cannot
handle before it reaches the model.

## Requirements

### Requirement: Upload by drag-and-drop or file picker
The home page SHALL show one upload area. The user SHALL be able to drop a file on it or click
it to open a file picker. The picker SHALL offer only PDF files. (F2)

#### Scenario: Drop a PDF
- **WHEN** the user drops a PDF file on the upload area
- **THEN** the app starts parsing that file

#### Scenario: Pick a PDF
- **WHEN** the user clicks the upload area and picks a PDF file
- **THEN** the app starts parsing that file

### Requirement: Accept PDF files only
The app SHALL accept a file only when it is a PDF. The browser and the server both check it,
and the server checks the file content itself, not only its name or type. (F1, F4)

#### Scenario: Non-PDF file in the browser
- **WHEN** the user drops or picks a file that is not a PDF (for example a `.png`)
- **THEN** the app does not send it and shows "Only PDF files are supported."

#### Scenario: Renamed non-PDF reaches the server
- **WHEN** the server receives a file named `.pdf` whose content is not a PDF
- **THEN** the server refuses it and the app shows "Only PDF files are supported."

### Requirement: File size limit
The app SHALL refuse files larger than 10 MB, in the browser and on the server. The upload
area SHALL state the limit. (F4)

#### Scenario: File too large
- **WHEN** the user drops or picks a PDF larger than 10 MB
- **THEN** the app does not parse it and shows "The file is too large. The limit is 10 MB."

#### Scenario: Empty file
- **WHEN** the user drops or picks an empty file
- **THEN** the app does not parse it and shows "We could not read this PDF. Try another file."

### Requirement: Processing feedback
While a file is being parsed, the app SHALL show a loading state and SHALL NOT accept another
file. (F3)

#### Scenario: Loading state while parsing
- **WHEN** the user uploads a valid PDF
- **THEN** the app shows a loading indicator until the result or an error appears

#### Scenario: Second file during parsing
- **WHEN** the user drops another file while the first one is still parsing
- **THEN** the app ignores the second file

### Requirement: One invoice at a time
A new upload SHALL replace the previous result or error. (Brief scope: one invoice at a time.)

#### Scenario: Upload after a result
- **GIVEN** a parsed invoice is on screen
- **WHEN** the user uploads another PDF
- **THEN** the old result is cleared and the new result or error replaces it
