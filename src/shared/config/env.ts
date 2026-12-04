import "server-only";
import { z } from "zod";
import { AppError } from "@/shared/lib/app-error";

const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
});

export function getAnthropicApiKey(): string {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    throw new AppError("INTERNAL", {
      cause: new Error("ANTHROPIC_API_KEY is not set"),
    });
  }

  return result.data.ANTHROPIC_API_KEY;
}
