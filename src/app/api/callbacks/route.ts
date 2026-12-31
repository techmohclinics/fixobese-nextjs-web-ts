import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import {
  BEST_TIMES,
  CALLBACK_SOURCES,
  CALLBACK_STATUSES,
  HELP_WITH,
  mapCallback,
  mapCallbacks,
} from "@/lib/callbacks";

const query = z.object({
  status: z.enum(CALLBACK_STATUSES).optional(),
  clinic: z.string().min(1).max(140).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .default(25)
    .transform((n) => Math.min(n, 100)),
});

/**
 * GET /api/callbacks?status&clinic&page&pageSize (`portal.scheduling.callbacks_list`,
 * `callback.work`). The ERP returns no total: the screen pages until a short page.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.callbacks_list",
      undefined,
      {
        http: "GET",
        query: {
          status: q.status,
          clinic: q.clinic,
          page: q.page,
          page_size: q.pageSize,
        },
      },
    );
    const res = apiSuccess(mapCallbacks(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}

const add = z.object({
  clinic: z.string().min(1).max(140),
  name: z.string().trim().min(1).max(50),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/),
  source: z.enum(CALLBACK_SOURCES),
  helpWith: z.enum(HELP_WITH).nullish(),
  bestTime: z.enum(BEST_TIMES).nullish(),
  note: z.string().trim().max(300).nullish(),
});

/**
 * POST /api/callbacks (`portal.scheduling.add_callback`, `callback.work`): the front desk
 * adds a WhatsApp or phone enquiry. Forwards the browser's Idempotency-Key.
 */
export async function POST(request: Request) {
  const parsed = add.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return apiFailure("validation_error", 422, {
      details: { fields: parsed.error.issues.map((i) => String(i.path[0])) },
    });
  const b = parsed.data;
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.add_callback",
      {
        clinic: b.clinic,
        person_name: b.name,
        mobile: b.mobile,
        source: b.source,
        help_with: b.helpWith ?? null,
        best_time: b.bestTime ?? null,
        note: b.note || null,
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapCallback(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
