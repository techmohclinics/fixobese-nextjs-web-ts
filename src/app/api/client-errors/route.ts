import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { logEvent } from "@/lib/logging/log";
import { sanitizeStack } from "@/lib/logging/client-report";
import { routePattern } from "@/lib/logging/log";

const body = z.object({
  name: z.string().max(80),
  route: z.string().max(200),
  stack: z.string().max(2000).optional(),
  digest: z.string().max(80).optional(),
});

/**
 * POST /api/client-errors: a browser error report (HRD-006). The fields are cleaned again here,
 * so a client that sends more than the reporter does still cannot put a query string, a name or an
 * ID in the log. Public on purpose (an error can happen before sign-in); it only writes a log line.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 6000) return apiFailure("validation_error", 413);
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    /* handled below */
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) return apiFailure("validation_error", 422);
  logEvent("error", "client_error", {
    name: parsed.data.name.replace(/[^\w.$-]/g, ""),
    route: routePattern(parsed.data.route),
    stack: sanitizeStack(`x\n${parsed.data.stack ?? ""}`),
    digest: parsed.data.digest,
  });
  return apiSuccess({ received: true });
}
