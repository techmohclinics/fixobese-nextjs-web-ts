import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { getAllNavigation, routeAccessFor } from "@/nav";
import { PORTAL_ROLES, type PortalRole } from "@/lib/portal-role";

/**
 * HRD-001, pages: every page under `src/app/(portal)` goes through the route gate, is owned by
 * exactly the menus that should own it, and is refused to every other portal. The gate answers from
 * the roles and capabilities in the ERP session (never from the browser); the server checks again
 * on every API call (see `route-matrix.test.ts`).
 */
const root = join(process.cwd(), "src/app/(portal)");

const pages = (() => {
  const out: { file: string; url: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name === "page.tsx") {
        const rel = full
          .slice(root.length)
          .split(sep)
          .filter((s) => s && !/^\(.*\)$/.test(s) && s !== "page.tsx");
        out.push({ file: full, url: `/${rel.join("/")}` });
      }
    }
  };
  walk(root);
  return out;
})();

const everyCapability = (role: PortalRole) => [
  ...new Set(getAllNavigation(role).flatMap((i) => i.capability ?? [])),
];
const SAMPLE = (url: string) =>
  url.replace("[id]", "FXO-1").replace("[...slug]", "nothing/here");

describe("HRD-001 pages", () => {
  it("TC-HRD-001-06 every portal page checks the route gate before it shows anything", () => {
    const ungated = pages
      .filter(
        ({ file }) =>
          !/RouteGate|requireRoute/.test(readFileSync(file, "utf8")),
      )
      .map((p) => p.url);
    expect(ungated).toEqual([]);
  });

  it("TC-HRD-001-06 every portal page URL is owned by some menu, except the catch-all that shows not-found", () => {
    const unowned = pages
      .map((p) => p.url)
      .filter((u) => !u.includes("[...slug]"))
      .filter((u) => {
        const url = SAMPLE(u);
        return !PORTAL_ROLES.some(
          (r) => routeAccessFor(url, [r], everyCapability(r)).allowed,
        );
      });
    expect(unowned).toEqual([]);
  });

  it("TC-HRD-001-06 a person holding one portal, with every capability it offers, can open only the URLs that portal's menu owns", () => {
    const leaks: string[] = [];
    for (const role of PORTAL_ROLES) {
      const owned = new Set(
        getAllNavigation(role).flatMap((i) => [
          i.href,
          ...(i.alsoActiveFor ?? []),
        ]),
      );
      for (const { url } of pages) {
        // /home lands every portal user on their own start, so no menu "owns" it.
        if (url.includes("[...slug]") || url === "/home") continue;
        const u = SAMPLE(url);
        const allowed = routeAccessFor(
          u,
          [role],
          everyCapability(role),
        ).allowed;
        const ownsIt = [...owned].some((h) => u === h || u.startsWith(`${h}/`));
        if (allowed !== ownsIt) leaks.push(`${role} ${u} allowed=${allowed}`);
      }
    }
    expect(leaks).toEqual([]);
  });

  it("TC-HRD-001-06 each pair of portals: a page that only the other portal owns is forbidden, not hidden, and reveals nothing", () => {
    const wrong: string[] = [];
    for (const a of PORTAL_ROLES)
      for (const b of PORTAL_ROLES) {
        if (a === b) continue;
        const aOwns = new Set(
          pages
            .filter(
              ({ url }) =>
                routeAccessFor(SAMPLE(url), [a], everyCapability(a)).allowed,
            )
            .map((p) => p.url),
        );
        for (const { url } of pages) {
          if (url.includes("[...slug]") || aOwns.has(url)) continue;
          const r = routeAccessFor(SAMPLE(url), [a], everyCapability(a));
          // Exists (so the user sees "not allowed") but is not allowed.
          if (!r.exists || r.allowed) wrong.push(`${a} -> ${url} (${b})`);
        }
      }
    expect([...new Set(wrong)]).toEqual([]);
  });

  it("TC-HRD-001-06 /home opens for every portal and for nobody without one", () => {
    for (const role of PORTAL_ROLES)
      expect(routeAccessFor("/home", [role]).allowed).toBe(true);
    expect(routeAccessFor("/home", []).allowed).toBe(false);
  });

  it("TC-HRD-001-07 a person with no portal can open no page, whatever capabilities they hold", () => {
    const all = PORTAL_ROLES.flatMap(everyCapability);
    for (const { url } of pages)
      expect(routeAccessFor(SAMPLE(url), [], all).allowed, url).toBe(false);
  });

  it("TC-HRD-001-08 a page owned by a capability is closed to a portal user who lacks it", () => {
    const open: string[] = [];
    for (const role of PORTAL_ROLES)
      for (const item of getAllNavigation(role).filter((i) => i.capability))
        if (routeAccessFor(item.href, [role], []).allowed)
          open.push(`${role} ${item.href}`);
    expect(open).toEqual([]);
  });
});
