import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  labTestInput,
  mapLabTests,
  optionsSchema,
  toLabTestBody,
} from "@/lib/masters/erp-records";
import { failMasterSave } from "@/lib/masters/route-helpers";

/** GET /api/masters/lab-tests: the records plus the OASIS fields and units to pick from. */
export async function GET() {
  try {
    const list = await staffCall<unknown>(
      "portal.masters.lab_tests",
      undefined,
      { http: "GET" },
    );
    const options = await staffCall<unknown>(
      "portal.masters.lab_test_options",
      undefined,
      {
        http: "GET",
      },
    );
    const o = optionsSchema.parse(options.data);
    const res = apiSuccess({
      rows: mapLabTests(list.data),
      options: { oasisFields: o.oasis_fields, units: o.units },
    });
    res.headers.set("Cache-Control", "no-store");
    return options.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/** POST /api/masters/lab-tests: add or edit; a new unit is added by the ERP. */
export async function POST(request: Request) {
  const parsed = labTestInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.save_lab_test",
      toLabTestBody(parsed.data),
    );
    return finish(apiSuccess(mapLabTests({ lab_tests: [data] })[0]));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failMasterSave(error, {
      lab_test: "name",
      oasis_field: "oasisField",
      normal_range: "normalRange",
    });
  }
}
