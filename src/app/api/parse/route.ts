import { parseInvoice } from "@/features/parse-invoice/server/parse-invoice";
import type { ParseErrorBody } from "@/features/parse-invoice/model/types";
import { AppError } from "@/shared/lib/app-error";
import { MAX_FILE_SIZE_BYTES } from "@/shared/lib/validate-pdf";

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

export async function POST(request: Request) {
  try {
    const file = await readUploadedFile(request);
    const bytes = new Uint8Array(await file.arrayBuffer());

    return Response.json(await parseInvoice(bytes));
  } catch (error) {
    return toErrorResponse(error);
  }
}

async function readUploadedFile(request: Request): Promise<File> {
  const contentLength = Number(request.headers.get("content-length"));

  if (contentLength > MAX_FILE_SIZE_BYTES + MULTIPART_OVERHEAD_BYTES) {
    throw new AppError("FILE_TOO_LARGE");
  }

  let file: FormDataEntryValue | null;

  try {
    file = (await request.formData()).get("file");
  } catch (error) {
    throw new AppError("INVALID_FILE_TYPE", { cause: error });
  }

  if (!(file instanceof File)) {
    throw new AppError("INVALID_FILE_TYPE");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppError("FILE_TOO_LARGE");
  }

  return file;
}

function toErrorResponse(error: unknown): Response {
  const appError =
    error instanceof AppError ? error : new AppError("INTERNAL", { cause: error });

  if (appError.status >= 500) {
    console.error(`[parse] ${appError.code}`, appError.cause ?? appError);
  }

  const body: ParseErrorBody = {
    error: { code: appError.code, message: appError.message },
  };

  return Response.json(body, { status: appError.status });
}
