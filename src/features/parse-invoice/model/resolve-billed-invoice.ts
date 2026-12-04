import type { ExtractedInvoice } from "@/entities/invoice/model/schema";

type ExtractedLineItem = ExtractedInvoice["lineItems"][number];

export type BilledLineItem = { description: string; amount: number };

type ResolveBilledInvoiceInput = {
  lineItems: ExtractedLineItem[];
  total: number | null;
};

type BilledInvoice = {
  lineItems: BilledLineItem[];
  total: number;
  totalIsCalculated: boolean;
};

function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toBilledLines(line: ExtractedLineItem): BilledLineItem[] {
  const rows: BilledLineItem[] = [
    { description: line.description, amount: line.amount },
  ];

  if (line.discount !== 0) {
    rows.push({
      description: `Discount: ${line.description}`,
      amount: -Math.abs(line.discount),
    });
  }

  return rows;
}

export function resolveBilledInvoice({
  lineItems,
  total,
}: ResolveBilledInvoiceInput): BilledInvoice {
  const billedLines = lineItems
    .flatMap(toBilledLines)
    .filter((line) => line.amount !== 0);

  if (total !== null && total !== 0) {
    return { lineItems: billedLines, total, totalIsCalculated: false };
  }

  const sum = billedLines.reduce((acc, line) => acc + line.amount, 0);

  return {
    lineItems: billedLines,
    total: roundToCents(sum),
    totalIsCalculated: true,
  };
}
