import type { Instrumentation } from "next";

/** Server errors Next.js catches (HRD-006): the route and error type only, never the message or the request body. */
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const { logEvent, routePattern } = await import("@/lib/logging/log");
  logEvent("error", "request_error", {
    name: err instanceof Error ? err.name : "Error",
    route: routePattern(request.path),
    method: request.method,
    routeKind: context.routeType,
    digest:
      typeof err === "object" && err !== null && "digest" in err
        ? String((err as { digest: unknown }).digest)
        : undefined,
  });
};
