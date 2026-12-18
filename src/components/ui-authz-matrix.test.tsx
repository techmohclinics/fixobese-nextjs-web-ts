import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import { getNavigation, routeAccessFor } from "@/nav";
import ActivityTab from "@/components/patient/activity-tab";
import PlanPanel from "@/components/patient/plan-panel";

/**
 * ADM-097, the screen half: what a person sees follows their capabilities, never a role name
 * (route, menu and page props), and a patient outside the user's clinics shows the same
 * not-found state as an unknown one, with no data. The per-control tests live with each
 * screen; this file is the cross-cutting table.
 */
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Screens of ADM-050 to ADM-096, the capability that opens each, as the ERP appendix names it.
const SCREENS: { path: string; item: string; capability: string }[] = [
  {
    path: "/appointments",
    item: "appointments",
    capability: "appointment.view",
  },
  {
    path: "/online-visit-links",
    item: "online-visit-links",
    capability: "appointment.view",
  },
  {
    path: "/counselling-sessions",
    item: "counselling-sessions",
    capability: "callback.work",
  },
  {
    path: "/gym-trainer-requests",
    item: "gym-trainer-requests",
    capability: "session_request.work",
  },
  {
    path: "/personal-trainers",
    item: "gym-coaches",
    capability: "trainer.assign",
  },
  {
    path: "/activity-settings",
    item: "activity-settings",
    capability: "settings.activity_view",
  },
  {
    path: "/exercise-masters",
    item: "exercise-masters",
    capability: "masters.exercises",
  },
  { path: "/patients", item: "patients", capability: "patient.view" },
];
const OTHERS = (cap: string) =>
  SCREENS.map((s) => s.capability).filter((c) => c !== cap);

describe("ADM-097 screens follow capabilities", () => {
  it("TC-ADM-097-07 each screen opens only with its capability, and the menu draws it only then", () => {
    for (const s of SCREENS) {
      expect(routeAccessFor(s.path, ["admin"], [s.capability]), s.path).toEqual(
        {
          exists: true,
          allowed: true,
        },
      );
      expect(
        routeAccessFor(s.path, ["admin"], OTHERS(s.capability)).allowed,
        `${s.path} without ${s.capability}`,
      ).toBe(false);
      expect(
        getNavigation("admin", [s.capability]).map((i) => i.id),
        s.path,
      ).toContain(s.item);
      expect(
        getNavigation("admin", OTHERS(s.capability)).map((i) => i.id),
        s.path,
      ).not.toContain(s.item);
    }
  });

  it("TC-ADM-097-08 with no capabilities at all, none of these screens opens or is drawn", () => {
    for (const s of SCREENS) {
      expect(routeAccessFor(s.path, ["admin"], []).allowed, s.path).toBe(false);
    }
    const ids = getNavigation("admin", []).map((i) => i.id);
    for (const s of SCREENS) expect(ids).not.toContain(s.item);
  });

  it("TC-ADM-097-09 an Endocrinologist reaches an admin screen only by holding both the Admin portal and the capability", () => {
    const [s] = SCREENS;
    // Capability without the portal: the Endocrinologist menu does not own the screen.
    expect(
      routeAccessFor(s.path, ["endocrinologist"], [s.capability]).allowed,
    ).toBe(false);
    // Both portals, capability held: one merged menu with the screen.
    expect(
      routeAccessFor(s.path, ["endocrinologist", "admin"], [s.capability])
        .allowed,
    ).toBe(true);
    // Both portals, capability missing: not allowed, not drawn.
    expect(
      routeAccessFor(s.path, ["endocrinologist", "admin"], []).allowed,
    ).toBe(false);
    expect(
      getNavigation(["endocrinologist", "admin"], []).map((i) => i.id),
    ).not.toContain(s.item);
    expect(
      getNavigation(["endocrinologist", "admin"], [s.capability]).map(
        (i) => i.id,
      ),
    ).toContain(s.item);
  });

  it("TC-ADM-097-10 the scheduling and activity controls on the pages are decided by can(me, ...) only, never by a role name", () => {
    const pages = [
      "(admin)/appointments/page.tsx",
      "(admin)/counselling-sessions/page.tsx",
      "(admin)/online-visit-links/page.tsx",
      "(admin)/activity-settings/page.tsx",
      "(shared)/patients/[id]/page.tsx",
    ];
    const bad: string[] = [];
    for (const p of pages) {
      const src = readFileSync(
        join(process.cwd(), "src/app/(portal)", p),
        "utf8",
      );
      for (const m of src.matchAll(/\b(can[A-Z]\w*)=\{([^}]*)\}/g))
        if (!/can\(me, "/.test(m[2])) bad.push(`${p}: ${m[1]}`);
    }
    expect(bad).toEqual([]);
    // The menu tables name capabilities, never roles.
    const navDir = join(process.cwd(), "src/nav");
    for (const f of readdirSync(navDir).filter(
      (n) => n.endsWith(".ts") && !n.endsWith(".test.ts") && n !== "index.ts",
    ))
      expect(readFileSync(join(navDir, f), "utf8"), f).not.toMatch(
        /\b(roles?|portals?)\s*(===|!==|\.includes\()/,
      );
  });
});

const FOREIGN = "FXO-FOREIGN-1";
describe("ADM-097 a patient outside the user's clinics", () => {
  it("TC-ADM-097-11 the Activity tab shows the not-found text for an out-of-scope patient and the access text for a missing capability, never data, controls or the id", async () => {
    const texts: string[] = [];
    for (const kind of ["not_found", "forbidden"] as const) {
      request.mockImplementation(async () => {
        throw new AppError({ kind, status: 404 });
      });
      const view = renderWithProviders(
        <ActivityTab canAssign canEndPlan canExtendPlan patientId={FOREIGN} />,
      );
      await waitFor(() =>
        expect(screen.getAllByRole("alert").length).toBeGreaterThan(0),
      );
      texts.push(
        screen
          .getAllByRole("alert")
          .map((a) => a.textContent)
          .join("|"),
      );
      expect(
        screen.queryByRole("button", { name: "Assign trainer" }),
      ).toBeNull();
      expect(screen.queryByRole("button", { name: "Change" })).toBeNull();
      expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Extend plan" })).toBeNull();
      view.unmount();
    }
    // Out of scope reads as not found (the same words as the patient page); a missing capability says so.
    expect(texts[0]).toContain("We couldn't find what you were looking for.");
    expect(texts[1]).toContain("You don't have access to this.");
    for (const text of texts) expect(text).not.toContain(FOREIGN);
  });

  it("TC-ADM-097-12 the plan panel shows no plan and no End or Extend button when the patient is out of scope", async () => {
    request.mockImplementation(async () => {
      throw new AppError({ kind: "not_found", status: 404 });
    });
    renderWithProviders(<PlanPanel canEnd canExtend patientId={FOREIGN} />);
    await waitFor(() => expect(request).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Extend plan" })).toBeNull();
    expect(document.body.textContent).not.toContain(FOREIGN);
  });
});
