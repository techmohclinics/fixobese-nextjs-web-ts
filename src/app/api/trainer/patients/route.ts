import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapTrainerPatients, PLAN_FILTERS } from "@/lib/trainer/patients";

const query = z.object({
  planStatus: z.enum(PLAN_FILTERS).default("all"),
  search: z.string().max(140).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n) => [20, 100, 500, 2500].includes(n))
    .default(20),
});

/** GET /api/trainer/patients?planStatus&search&page&pageSize: the patients assigned to the signed-in trainer (`trainer.trainer_patients`, `trainer_home.view`). The ERP searches (name, mobile, patient ID), filters and pages. */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { planStatus, search, page, pageSize } = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.trainer.trainer_patients",
      undefined,
      {
        http: "GET",
        query: {
          plan_status: planStatus,
          page,
          page_size: pageSize,
          ...(search?.trim() ? { search: search.trim() } : {}),
        },
      },
    );
    const res = apiSuccess(mapTrainerPatients(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
