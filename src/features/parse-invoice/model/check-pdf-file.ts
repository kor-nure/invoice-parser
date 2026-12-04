import { getErrorMessage } from "@/shared/lib/app-error";
import { MAX_FILE_SIZE_BYTES } from "@/shared/lib/validate-pdf";

type FileInfo = Pick<File, "name" | "type" | "size">;

export function checkPdfFile({ name, type, size }: FileInfo): string | null {
  const looksLikePdf =
    type === "application/pdf" ||
    (type === "" && name.toLowerCase().endsWith(".pdf"));

  if (!looksLikePdf) {
    return getErrorMessage("INVALID_FILE_TYPE");
  }

  if (size === 0) {
    return getErrorMessage("UNREADABLE_PDF");
  }

  if (size > MAX_FILE_SIZE_BYTES) {
    return getErrorMessage("FILE_TOO_LARGE");
  }

  return null;
}
