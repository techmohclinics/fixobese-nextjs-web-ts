import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  dietTemplateInput,
  mapDietTemplate,
  mapDietTemplates,
  toDietTemplateBody,
} from "@/lib/masters/diet-templates";
import { failMasterSave } from "@/lib/masters/route-helpers";

/** GET /api/masters/diet-templates (`masters.diet_templates`): every template, last updated first. */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.diet_templates",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapDietTemplates(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/** POST /api/masters/diet-templates: add or edit; `modified` from the list guards against a stale edit. */
export async function POST(request: Request) {
  const parsed = dietTemplateInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.save_diet_template",
      toDietTemplateBody(parsed.data),
    );
    return finish(apiSuccess(mapDietTemplate(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failMasterSave(error, { template: "name" });
  }
}
