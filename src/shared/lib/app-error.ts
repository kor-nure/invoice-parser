export type AppErrorCode =
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "UNREADABLE_PDF"
  | "NO_LINE_ITEMS"
  | "CURRENCY_UNKNOWN"
  | "CURRENCY_UNSUPPORTED"
  | "EXTRACTION_FAILED"
  | "RATES_FAILED"
  | "INTERNAL";

type ErrorDefinition = { status: number; message: string };

const ERROR_DEFINITIONS: Record<AppErrorCode, ErrorDefinition> = {
  INVALID_FILE_TYPE: { status: 400, message: "Only PDF files are supported." },
  FILE_TOO_LARGE: {
    status: 413,
    message: "The file is too large. The limit is 10 MB.",
  },
  UNREADABLE_PDF: {
    status: 422,
    message: "We could not read this PDF. Try another file.",
  },
  NO_LINE_ITEMS: {
    status: 422,
    message: "We could not find invoice line items in this PDF.",
  },
  CURRENCY_UNKNOWN: {
    status: 422,
    message: "Could not identify the invoice currency.",
  },
  CURRENCY_UNSUPPORTED: {
    status: 422,
    message:
      "This invoice currency is not supported. Only USD, EUR and GBP are supported.",
  },
  EXTRACTION_FAILED: {
    status: 502,
    message: "Invoice reading failed. Please try again.",
  },
  RATES_FAILED: {
    status: 502,
    message: "Could not load exchange rates. Please try again.",
  },
  INTERNAL: { status: 500, message: "Something went wrong. Please try again." },
};

export const NETWORK_ERROR_MESSAGE =
  "Network error. Check your connection and try again.";

export function getErrorMessage(code: AppErrorCode): string {
  return ERROR_DEFINITIONS[code].message;
}

function getErrorStatus(code: AppErrorCode): number {
  return ERROR_DEFINITIONS[code].status;
}

type AppErrorOptions = { message?: string; cause?: unknown };

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;

  constructor(code: AppErrorCode, options: AppErrorOptions = {}) {
    super(options.message ?? getErrorMessage(code), { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.status = getErrorStatus(code);
  }
}

export function createUnsupportedCurrencyError(currency: string): AppError {
  return new AppError("CURRENCY_UNSUPPORTED", {
    message: `This invoice is in ${currency}. Only USD, EUR and GBP are supported.`,
  });
}
