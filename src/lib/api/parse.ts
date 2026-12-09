import { z } from "zod";
import { AppError } from "@/lib/errors/app-error";

/**
 * Validate a transport payload at the trust boundary. A mismatch becomes
 * `server` / `invalid_response`; the payload itself is never logged or attached.
 */
export function parseResponse<S extends z.ZodType>(
  schema: S,
  payload: unknown,
  requestId?: string,
): z.infer<S> {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new AppError({ kind: "server", code: "invalid_response", requestId });
  }
  return result.data;
}
