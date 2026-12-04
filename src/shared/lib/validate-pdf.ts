import { AppError } from "@/shared/lib/app-error";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d];

export function assertValidPdf(bytes: Uint8Array): void {
  if (bytes.length === 0) {
    throw new AppError("UNREADABLE_PDF");
  }

  if (bytes.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError("FILE_TOO_LARGE");
  }

  const hasSignature = PDF_SIGNATURE.every((byte, index) => bytes[index] === byte);

  if (!hasSignature) {
    throw new AppError("INVALID_FILE_TYPE");
  }
}
