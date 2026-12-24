// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_ROUTE_MATRIX } from "@/lib/authz/route-matrix";

const record = vi.fn(async () => undefined);
vi.mock("server-only", () => ({}));
vi.mock("@/lib/audit/record", () => ({ audit: { record } }));
vi.mock("@/lib/auth/session", () => ({
  getSession: async () => ({
    status: "ok",
    me: {
      user: { id: "trainer@clinic.test" },
      roles: [{ id: "FX Gym Trainer" }],
    },
  }),
}));
beforeEach(() => record.mockClear());

const ROOT = join(process.cwd(), "src/app/api/trainer");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : n === "route.ts" ? [p] : [];
  });
const inventory = () =>
  files(ROOT).flatMap((f) => {
    const path =
      "/" +
      relative(join(process.cwd(), "src/app"), f)
        .split(sep)
        .slice(0, -1)
        .join("/");
    return [
      ...readFileSync(f, "utf8").matchAll(
        /export async function (GET|POST|PUT|PATCH|DELETE)\b/g,
      ),
    ].map((m) => `${m[1]} ${path}`);
  });

// Everything a trainer may write, by route. Nothing else exists: no prescription, diet, record,
// demographics, care team or package write is reachable from the trainer's API (TRN-031 AC-2, AC-3).
const TRAINER_WRITES = [
  "POST /api/trainer/alerts/dismiss",
  "POST /api/trainer/availability",
  "POST /api/trainer/exercises",
  "POST /api/trainer/exercises/image",
  "POST /api/trainer/mark",
  "POST /api/trainer/plans/copy",
  "POST /api/trainer/plans/edit",
  "POST /api/trainer/plans/publish",
  "POST /api/trainer/plans/save",
  "POST /api/trainer/undo",
];

describe("TRN-031 trainer permission matrix", () => {
  it("TC-TRN-031-01 every trainer API route has a row in the route matrix, and the matrix lists no trainer route that does not exist", () => {
    const found = inventory().sort();
    const listed = API_ROUTE_MATRIX.map(([k]) => k)
      .filter((k) => k.includes(" /api/trainer/"))
      .sort();
    expect(found.length).toBeGreaterThan(15);
    expect(found).toEqual(listed);
  });

  it("TC-TRN-031-02 the trainer's write routes are exactly the list above; none touches prescriptions, diet, records, demographics, care team or packages", () => {
    const writes = inventory()
      .filter((k) => !k.startsWith("GET "))
      .sort();
    expect(writes).toEqual(TRAINER_WRITES);
    expect(writes.join(" ")).not.toMatch(
      /\/(prescriptions?|diet|labs?|oasis|medic\w*|demographics|care|packages?|patients)\b/i,
    );
  });

  it("TC-TRN-031-04 the exercise a trainer adds carries no 'shown to patients' control and no route edits or deactivates an exercise", () => {
    const source = readFileSync(join(ROOT, "exercises/route.ts"), "utf8");
    expect(source).not.toMatch(/shown_to_patients|save_exercise|PATCH|DELETE/);
    expect(
      inventory()
        .filter((k) => /exercises/.test(k))
        .sort(),
    ).toEqual([
      "POST /api/trainer/exercises",
      "POST /api/trainer/exercises/image",
    ]);
  });

  it("TC-TRN-031-10 a refused write is audited with the endpoint, the code and one record id, and never the request body", async () => {
    const { auditDenied } = await import("@/lib/audit/denied");
    const { V1Error } = await import("@/lib/erp/v1-client");
    await auditDenied(
      new V1Error({ status: 403, code: "OUT_OF_SCOPE", message: "ERP text" }),
      "portal.exercise_logs.mark_exercise",
      {
        patient: "FXO-9",
        date: "2026-12-24",
        slot: "plan:P:1:1:1",
        sets: [{ reps: 12, weight: 40, done: true }],
        note: "health detail",
      },
    );
    expect(record).toHaveBeenCalledTimes(1);
    const entry = (record.mock.calls[0] as unknown[])[0] as Record<
      string,
      unknown
    >;
    expect(entry).toMatchObject({
      actor: "trainer@clinic.test",
      role: "FX Gym Trainer",
      action: "portal.exercise_logs.mark_exercise",
      recordId: "patient:FXO-9",
      outcome: "denied",
      meta: { code: "OUT_OF_SCOPE", status: 403 },
    });
    const text = JSON.stringify(entry);
    expect(text).not.toMatch(/health detail|reps|weight|ERP text/);
  });

  it("TC-TRN-029-01 the portal creates no alert and sends no push for a trainer event: those are the ERP's, and no trainer route reaches the notification endpoints", () => {
    for (const f of files(ROOT)) {
      const source = readFileSync(f, "utf8");
      expect(source, f).not.toMatch(
        /notifications?\.|\.push\b|send_push|web_push/i,
      );
    }
  });
});
