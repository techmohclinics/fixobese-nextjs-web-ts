import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { commentInputSchema } from "@/lib/patient/comments";
import { demoAddComment, demoFeed } from "@/lib/patient/fixtures/comments";

const demo = () => process.env.DEMO_COMMENTS === "true";

/** Without the ERP endpoints the section answers 404 `not_available` and the page hides it. */
const notAvailable = () => apiFailure("not_available", 404);

/**
 * Confirms the signed-in user may see this patient before anything is returned
 * (the same check as the overview), so the demo data cannot leak scope.
 */
async function checkScope(id: string) {
  return staffCall<unknown>("portal.patient.overview", undefined, {
    http: "GET",
    query: { patient: id },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!demo()) return notAvailable();
  const { id } = await params;
  try {
    const { finish } = await checkScope(id);
    const res = apiSuccess(demoFeed(id));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    return apiFailure("not_found", 404);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!demo()) return notAvailable();
  const parsed = commentInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { id } = await params;
  try {
    const { finish } = await checkScope(id);
    const me = await staffCall<{ user?: { full_name?: string } }>(
      "portal.me.get",
      undefined,
      { http: "GET" },
    );
    const author = me.data?.user?.full_name ?? "Staff";
    return finish(
      apiSuccess(demoAddComment(id, author, parsed.data.text), undefined, 201),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    return failFromError(error);
  }
}
