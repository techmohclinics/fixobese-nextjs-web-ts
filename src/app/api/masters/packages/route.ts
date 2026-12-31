import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapPackage,
  mapPackageOptions,
  mapPackages,
  packageInput,
  toPackageBody,
} from "@/lib/masters/packages";
import { failMasterSave } from "@/lib/masters/route-helpers";

/** GET /api/masters/packages: the packages in the user's clinics plus what the builder offers (`package.edit`). */
export async function GET() {
  try {
    // One after another so a token refresh happens once.
    const list = await staffCall<unknown>(
      "portal.packages.packages",
      undefined,
      { http: "GET" },
    );
    const options = await staffCall<unknown>(
      "portal.packages.package_options",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess({
      rows: mapPackages(list.data),
      options: mapPackageOptions(options.data),
    });
    res.headers.set("Cache-Control", "no-store");
    return options.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/masters/packages: add (no id) or save (id + modified) a package. The ERP checks
 * name, duration, clinics and staff; a clinic outside the user's scope is a 403 and a stale
 * `modified` a 409. A package is never deleted, only made Inactive (`active`).
 */
export async function POST(request: Request) {
  const parsed = packageInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.packages.save_package",
      toPackageBody(parsed.data),
    );
    return finish(apiSuccess(mapPackage(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("forbidden", 403);
    return failMasterSave(error, { package_name: "name" });
  }
}
