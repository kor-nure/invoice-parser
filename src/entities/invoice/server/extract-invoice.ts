import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropicApiKey } from "@/shared/config/env";
import { AppError } from "@/shared/lib/app-error";
import {
  extractedInvoiceSchema,
  normalizeCurrency,
  type ExtractedInvoice,
} from "@/entities/invoice/model/schema";

const MODEL = "claude-sonnet-5-5";
const MAX_OUTPUT_TOKENS = 16_000;
const REQUEST_TIMEOUT_MS = 60_000;
const MAX_RETRIES = 1;

const SYSTEM_PROMPT = `You read invoice PDFs and return structured data. The PDF may be a scan, so read the page images when there is no text.

Rules:
- Amounts: plain numbers in the invoice's own currency, with no symbols and no thousands separators. Read the invoice's number format correctly: "19.572,00" is 19572 and "1,234.50" is 1234.5.
- Line items: the billed items as printed, each with the amount printed against that item. When an item shows both a net amount and a tax-inclusive amount, use the tax-inclusive amount. Tax, shipping and fee rows shown only below the items are line items of their own. Do not return as line items: breakdown rows that belong to an item, subtotal rows, and blank rows or rows with a zero amount.
- Descriptions: the item name as printed. When a billing period or date range is printed with the item (for example on the line under it), add it in parentheses: "Pro Plan (May 4 – Jun 3, 2026)". Do not add quantities, unit prices or breakdown text.
- Discounts: for each item, return in "discount" the sum of the discount rows printed for that item (for example "Discount -$0.02" under it), as a negative number, or 0 when it has none. Do not subtract it from the amount yourself, and do not return discount rows as line items.
- Total: the final amount due, as printed (for example "Total", "Amount due" or "Balance due"). If the invoice shows no total, or only a blank, a dash or zero, return null. Never calculate or adjust the total, and never change a line to make the lines match the total.
- Currency: the ISO 4217 code of the invoice currency, taken only from a currency code, symbol or name printed on the invoice. A lone "$" means USD unless the invoice names another dollar currency such as CAD or AUD. Do not infer the currency from the seller's country, the address, the language or the number format. If the invoice does not state the currency, return null.
- currencyEvidence: a short quote from the invoice that shows the currency. Empty when the currency is null.
- If the document is not an invoice or has no billed lines, return no line items, a null total and a null currency.`;

export async function extractInvoice(pdf: Uint8Array): Promise<ExtractedInvoice> {
  const client = new Anthropic({
    apiKey: getAnthropicApiKey(),
    timeout: REQUEST_TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });

  let message;

  try {
    message = await client.messages.parse({
      model: MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: SYSTEM_PROMPT,
      output_config: {
        effort: "low",
        format: zodOutputFormat(extractedInvoiceSchema),
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: Buffer.from(pdf).toString("base64"),
              },
            },
            { type: "text", text: "Extract the invoice data from this PDF." },
          ],
        },
      ],
    });
  } catch (error) {
    throw mapAnthropicError(error);
  }

  if (message.stop_reason === "refusal") {
    throw new AppError("EXTRACTION_FAILED", {
      cause: new Error("The model refused to read the document"),
    });
  }

  if (message.parsed_output === null) {
    throw new AppError("EXTRACTION_FAILED", {
      cause: new Error(`No valid output (stop reason: ${message.stop_reason})`),
    });
  }

  return {
    ...message.parsed_output,
    currency: normalizeCurrency(message.parsed_output.currency),
  };
}

function mapAnthropicError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Anthropic.BadRequestError && /pdf/i.test(error.message)) {
    return new AppError("UNREADABLE_PDF", { cause: error });
  }

  return new AppError("EXTRACTION_FAILED", { cause: error });
}
