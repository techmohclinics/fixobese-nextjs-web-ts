import { apiFailure } from "@/lib/api/response";
import { mapWeek, saveInput, weekQuery } from "@/lib/trainer/availability";
import { planCall } from "@/lib/trainer/plan-routes";

/** GET /api/trainer/availability?weekOf= (`my_availability`, `trainer_availability.view_own`): the signed-in trainer's own week. The ERP knows who they are; nothing names a trainer. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const parsed = weekQuery.safeParse({ weekOf: q.get("weekOf") || undefined });
  if (!parsed.success) return apiFailure("invalid_request", 422);
  return planCall("portal.trainer_availability.my_availability", mapWeek, {
    query: parsed.data.weekOf ? { week_of: parsed.data.weekOf } : {},
  });
}

/**
 * POST /api/trainer/availability (`save_my_availability`, `trainer_availability.edit_own`): the whole
 * week from today on (a day left out is cleared). Needs an Idempotency-Key so a retry returns the
 * first answer; a stale `version` is a 409.
 */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = saveInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const i = parsed.data;
  return planCall("portal.trainer_availability.save_my_availability", mapWeek, {
    body: {
      week_of: i.weekOf,
      version: i.version,
      days: i.days.map((d) => ({
        date: d.date,
        periods: d.periods.map((p) => ({
          clinic: p.clinic,
          from_time: p.from,
          to_time: p.to,
        })),
      })),
    },
    idempotencyKey: key,
  });
}
